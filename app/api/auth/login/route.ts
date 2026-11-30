import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { loginSchema, normalizeEmail, normalizePhone, validateSafeRedirect } from '@/lib/auth/validators';
import { verifyPassword } from '@/lib/auth/password';
import { verifyOtpCode } from '@/lib/auth/otp';
import { verifyTotpCode, hashRecoveryCode } from '@/lib/auth/totp';
import { decryptData, resolveTravelerPlainId } from '@/lib/crypto';
import { checkRateLimit, resetRateLimit } from '@/lib/auth/rateLimiter';
import { createAuthSession, attachSessionCookies, parseUserAgent } from '@/lib/auth/session';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';
import { BOOKING_INTENT_COOKIE_NAME, resumeBookingIntent } from '@/lib/booking/bookingIntent';

const MAX_FAILED_ATTEMPTS_BEFORE_LOCK = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || '';
    const body = await req.json();

    if (body.honeypot) {
      return NextResponse.json({ success: false, error: 'Incorrect details' }, { status: 401 });
    }

    const ipRate = checkRateLimit('LOGIN_IP', ip);
    if (!ipRate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many sign-in attempts. Please wait ${ipRate.retryAfterSeconds}s.`,
          requiresCaptcha: true,
        },
        { status: 429 }
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Incorrect details' }, { status: 400 });
    }

    const { method, email: rawEmail, password, phone: rawPhone, identifier: rawIdent, countryCode, otpCode, totpCode, rememberMe, redirectTo } =
      parsed.data;

    let user: any = null;
    let identifier = '';

    // If explicit PHONE_OTP with otpCode provided, maintain backward compatibility
    if (method === 'PHONE_OTP' && otpCode) {
      const phoneRes = normalizePhone(rawPhone || rawIdent || '', countryCode);
      if (!phoneRes.valid || !otpCode) {
        return NextResponse.json({ success: false, error: 'Incorrect details' }, { status: 401 });
      }
      identifier = phoneRes.e164;

      const acctRate = checkRateLimit('LOGIN_ACCOUNT', identifier);
      if (!acctRate.allowed) {
        return NextResponse.json(
          { success: false, error: 'Account temporarily locked due to repeated attempts.', requiresCaptcha: true },
          { status: 429 }
        );
      }

      const otpCheck = await verifyOtpCode({
        target: identifier,
        purpose: 'LOGIN',
        code: otpCode,
      });

      if (!otpCheck.valid) {
        await prisma.loginAttempt.create({
          data: {
            identifier,
            method: 'PHONE_OTP',
            ipAddress: ip,
            userAgent,
            success: false,
            failureReason: otpCheck.reason || 'INVALID_OTP',
            isSuspicious: acctRate.requiresCaptcha,
          },
        });
        return NextResponse.json({ success: false, error: 'Incorrect details' }, { status: 401 });
      }

      user = await prisma.user.findUnique({ where: { phone: identifier } });
      if (!user) {
        // Auto-provision verified mobile traveler account
        user = await prisma.user.create({
          data: {
            name: body.name || 'Verified Mobile Traveler',
            phone: identifier,
            phoneVerifiedAt: new Date(),
            role: 'CUSTOMER',
            status: 'ACTIVE',
            termsAcceptedAt: new Date(),
          },
        });
      } else if (!user.phoneVerifiedAt) {
        await prisma.user.update({
          where: { id: user.id },
          data: { phoneVerifiedAt: new Date() },
        });
      }
    } else {
      // Unified Number or Email + Password login (NO OTP REQUIRED)
      const input = (rawIdent || rawEmail || rawPhone || '').trim();
      if (!input || !password) {
        return NextResponse.json(
          { success: false, error: 'Please enter your mobile number or email address, and password.' },
          { status: 400 }
        );
      }

      const isEmail = input.includes('@');
      if (isEmail) {
        identifier = normalizeEmail(input);
        user = await prisma.user.findFirst({ where: { email: identifier } });
      } else {
        const phoneRes = normalizePhone(input, countryCode);
        const normPhone = phoneRes.valid ? phoneRes.e164 : input;
        identifier = normPhone;
        user = await prisma.user.findFirst({
          where: {
            OR: [
              { phone: normPhone },
              { phone: input },
              { phone: input.replace(/^0/, '+880') },
              { phone: input.startsWith('+880') ? '0' + input.slice(4) : input },
            ],
          },
        });
      }

      // Fallback cross-check in case user entered phone in email or email in phone
      if (!user) {
        const phoneRes = normalizePhone(input, countryCode);
        user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: normalizeEmail(input) },
              { phone: input },
              ...(phoneRes.valid ? [{ phone: phoneRes.e164 }] : []),
            ],
          },
        });
      }

      const acctRate = checkRateLimit('LOGIN_ACCOUNT', identifier);
      if (!acctRate.allowed) {
        return NextResponse.json(
          { success: false, error: 'Too many failed attempts. Please try again later.', requiresCaptcha: true },
          { status: 429 }
        );
      }

      // Check account lockout first
      if (user && user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        return NextResponse.json(
          {
            success: false,
            error: 'Account temporarily locked due to failed attempts. Please try again later.',
            requiresCaptcha: true,
          },
          { status: 401 }
        );
      }

      // Constant-time password verification
      const pwValid = verifyPassword(password, user?.passwordHash);

      if (!user || !pwValid) {
        if (user) {
          const nextFailed = (user.failedLoginCount || 0) + 1;
          const shouldLock = nextFailed >= MAX_FAILED_ATTEMPTS_BEFORE_LOCK;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginCount: nextFailed,
              lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null,
            },
          });

          await prisma.loginAttempt.create({
            data: {
              userId: user.id,
              identifier,
              method: isEmail ? 'EMAIL' : 'PHONE_PASSWORD',
              ipAddress: ip,
              userAgent,
              success: false,
              failureReason: shouldLock ? 'LOCKOUT_TRIGGERED' : 'INVALID_PASSWORD',
              isSuspicious: shouldLock,
            },
          });

          await logSecurityEvent({
            userId: user.id,
            action: 'FAILED_LOGIN',
            details: { failedCount: nextFailed, locked: shouldLock },
            ipAddress: ip,
            userAgent,
            severity: shouldLock ? 'WARN' : 'INFO',
          });
        } else {
          await prisma.loginAttempt.create({
            data: {
              identifier,
              method: isEmail ? 'EMAIL' : 'PHONE_PASSWORD',
              ipAddress: ip,
              userAgent,
              success: false,
              failureReason: 'USER_NOT_FOUND',
            },
          });
        }

        return NextResponse.json(
          { success: false, error: 'Incorrect mobile number/email or password.' },
          { status: 401 }
        );
      }
    }

    if (user.status === 'SUSPENDED') {
      return NextResponse.json(
        { success: false, error: 'Your account is currently suspended. Please contact support.' },
        { status: 403 }
      );
    }

    if (user.role !== 'CUSTOMER') {
      return NextResponse.json(
        {
          success: false,
          error: 'This website is exclusively for traveler accounts. Staff, agent, and admin accounts cannot sign in here.',
        },
        { status: 403 }
      );
    }

    // Check Two-Factor Authentication if the traveler has enabled TOTP
    const requires2FA = Boolean(user.totpEnabled);
    let twoFactorVerified = !requires2FA;

    if (requires2FA) {
      if (!totpCode) {
        return NextResponse.json({
          success: false,
          requiresTwoFactor: true,
          message: 'Please enter the 6-digit code from your Authenticator app or a recovery code.',
        });
      }

      const secretPlain = user.totpSecretEncrypted ? decryptData(user.totpSecretEncrypted) : '';
      const isTotpMatch = verifyTotpCode(secretPlain, totpCode);

      if (isTotpMatch) {
        twoFactorVerified = true;
      } else {
        // Check single-use recovery code
        const recHash = hashRecoveryCode(totpCode);
        const recRecord = await prisma.twoFactorRecoveryCode.findFirst({
          where: { userId: user.id, codeHash: recHash, usedAt: null },
        });
        if (recRecord) {
          await prisma.twoFactorRecoveryCode.update({
            where: { id: recRecord.id },
            data: { usedAt: new Date() },
          });
          twoFactorVerified = true;
        }
      }

      if (!twoFactorVerified) {
        return NextResponse.json(
          { success: false, requiresTwoFactor: true, error: 'Invalid 2FA verification code.' },
          { status: 401 }
        );
      }
    }

    // Cancel any scheduled account deletion if user logs back in during grace period
    if (user.status === 'DELETED_PENDING') {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { status: 'ACTIVE', deletionScheduledAt: null },
      });
    }

    resetRateLimit('LOGIN_ACCOUNT', identifier);

    // Check if this is a new device and send security alert
    const { deviceName } = parseUserAgent(userAgent);
    const existingDeviceSession = await prisma.authSession.findFirst({
      where: { userId: user.id, deviceName },
    });

    const { rawSessionToken, edgeBadgeToken, expiresAt } = await createAuthSession({
      userId: user.id,
      role: user.role,
      rememberMe,
      twoFactorVerified,
      ipAddress: ip,
      userAgent,
    });

    await prisma.loginAttempt.create({
      data: {
        userId: user.id,
        identifier,
        method,
        ipAddress: ip,
        userAgent,
        success: true,
      },
    });

    if (!existingDeviceSession && user.email) {
      await dispatchAuthNotification('NEW_DEVICE_LOGIN', {
        locale: user.preferredLanguage === 'bn' ? 'bn' : 'en',
        recipientEmail: user.email,
        userName: user.name,
        deviceName,
      });
    }

    await logSecurityEvent({
      userId: user.id,
      action: 'LOGIN',
      details: { method, deviceName, twoFactorVerified },
      ipAddress: ip,
      userAgent,
    });

    // Check unlinked guest bookings
    const unlinkedGuestBookingsCount = await prisma.booking.count({
      where: {
        userId: null,
        OR: [
          ...(user.email ? [{ guestEmail: user.email }] : []),
          ...(user.phone ? [{ guestPhone: user.phone }] : []),
        ],
      },
    });

    // Check and resume pending BookingIntent if exists
    const intentCookie = req.cookies.get(BOOKING_INTENT_COOKIE_NAME)?.value;
    let resumedIntent = null;
    if (intentCookie) {
      resumedIntent = await resumeBookingIntent(intentCookie, user.id);
    }

    const defaultDest = resumedIntent?.returnUrl || '/account';

    const safeRedirect = validateSafeRedirect(redirectTo, defaultDest);

    // Hydrate primary traveler for instant checkout autofill after login
    const primaryTravelerRecord =
      (await prisma.traveler.findFirst({ where: { userId: user.id, isPrimary: true } })) ||
      (await prisma.traveler.findFirst({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } }));

    let primaryTraveler: any = null;
    if (primaryTravelerRecord) {
      const { plainId, nidNumber, passportNumber } = resolveTravelerPlainId(primaryTravelerRecord);
      primaryTraveler = {
        id: primaryTravelerRecord.id,
        title: primaryTravelerRecord.title,
        firstName: primaryTravelerRecord.firstName,
        lastName: primaryTravelerRecord.lastName,
        dateOfBirth: primaryTravelerRecord.dateOfBirth,
        gender: primaryTravelerRecord.gender,
        nationality: primaryTravelerRecord.nationality,
        idType: primaryTravelerRecord.idType,
        idNumber: plainId,
        nidNumber,
        passportNumber,
        idNumberMasked: primaryTravelerRecord.idNumberMasked,
      };
    }

    const res = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        gender: user.gender || primaryTraveler?.gender || null,
        dateOfBirth: user.dateOfBirth || primaryTraveler?.dateOfBirth || null,
        nationality: user.nationality || primaryTraveler?.nationality || 'Bangladeshi',
        address: user.address || null,
        primaryTraveler,
        emailVerified: !!user.emailVerifiedAt,
        phoneVerified: !!user.phoneVerifiedAt,
        totpEnabled: user.totpEnabled,
        preferredLanguage: user.preferredLanguage,
        preferredCurrency: user.preferredCurrency,
        loyaltyPoints: user.loyaltyPoints,
      },
      unlinkedGuestBookingsCount,
      bookingIntent: resumedIntent,
      redirectTo: safeRedirect,
    });

    attachSessionCookies(res, rawSessionToken, edgeBadgeToken, expiresAt);
    return res;
  } catch (err: any) {
    console.error('[Login API] Error:', err.message);
    return NextResponse.json({ success: false, error: 'Incorrect details' }, { status: 500 });
  }
}
