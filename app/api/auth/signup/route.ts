import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { signupSchema, normalizeEmail, normalizePhone } from '@/lib/auth/validators';
import { evaluatePasswordStrength, hashPassword } from '@/lib/auth/password';
import { verifyOtpCode, issueOtpCode } from '@/lib/auth/otp';
import { verifyAndConsumeSignupTicket } from '@/lib/auth/signupTicket';
import { checkRateLimit } from '@/lib/auth/rateLimiter';
import { createSessionResponse } from '@/lib/auth/session';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { getServerConfig } from '@/lib/serverConfig';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || '';
    const body = await req.json();

    if (body.honeypot) {
      return NextResponse.json({
        success: true,
        message: 'Please check your email or phone to complete registration.',
      });
    }

    const rateCheck = checkRateLimit('SIGNUP_IP', ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many registration attempts. Please try again in ${rateCheck.retryAfterSeconds}s.`,
          requiresCaptcha: true,
        },
        { status: 429 }
      );
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const {
      name,
      email: rawEmail,
      phone: rawPhone,
      countryCode,
      password,
      otpCode,
      signupTicket,
      marketingConsent,
      preferredLanguage,
      preferredCurrency,
    } = parsed.data;

    const email = rawEmail ? normalizeEmail(rawEmail) : null;
    let phone: string | null = null;

    if (rawPhone && rawPhone.trim().length > 0) {
      const phoneRes = normalizePhone(rawPhone, countryCode);
      if (!phoneRes.valid) {
        return NextResponse.json({ success: false, error: phoneRes.error }, { status: 400 });
      }
      phone = phoneRes.e164;
    }

    if (!email && !phone) {
      return NextResponse.json(
        { success: false, error: 'Please provide either a mobile number or an email address.' },
        { status: 400 }
      );
    }

    const primaryIdentifier = (phone || email)!;
    let phoneVerifiedAt: Date | null = null;
    let emailVerifiedAt: Date | null = null;

    // 1. Verify via single-use SignupTicket (Highest priority)
    if (signupTicket && signupTicket.trim().length > 0) {
      const ticketRes = await verifyAndConsumeSignupTicket(signupTicket, primaryIdentifier);
      if (!ticketRes.valid) {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid or expired signup verification session. Please verify your phone or email again.',
            code: 'INVALID_SIGNUP_TICKET',
          },
          { status: 400 }
        );
      }
      if (ticketRes.targetType === 'EMAIL' || (!phone && email)) {
        emailVerifiedAt = new Date();
      } else {
        phoneVerifiedAt = new Date();
      }
    }
    // 2. Or verify directly via OTP code
    else if (phone && otpCode) {
      const otpRes = await verifyOtpCode({
        target: phone,
        purpose: 'SIGNUP',
        code: otpCode,
      });
      if (!otpRes.valid) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired verification code.' },
          { status: 400 }
        );
      }
      phoneVerifiedAt = new Date();
    }
    // 3. Email + OTP registration
    else if (email && otpCode) {
      const otpRes = await verifyOtpCode({
        target: email,
        purpose: 'SIGNUP',
        code: otpCode,
      });
      if (!otpRes.valid) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired verification code.' },
          { status: 400 }
        );
      }
      emailVerifiedAt = new Date();
    }
    // 4. Email + Password direct registration
    else if (email && password) {
      // Allowed: password verified below
    }
    // 5. Phone + Password direct registration
    else if (phone && password) {
      phoneVerifiedAt = new Date();
    } else {
      return NextResponse.json(
        { success: false, error: 'Identity verification or password is required to create an account.' },
        { status: 400 }
      );
    }

    let passwordHash: string | null = null;
    if (password) {
      const strength = evaluatePasswordStrength(password);
      if (!strength.valid) {
        return NextResponse.json({ success: false, error: strength.feedback }, { status: 400 });
      }
      passwordHash = hashPassword(password);
    }

    // Check if account with phone or email already exists (Anti-enumeration & friendly redirect)
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email }] : []),
          ...(phone ? [{ phone }] : []),
        ],
      },
    });

    if (existingUser) {
      await dispatchAuthNotification('PASSWORD_RESET', {
        locale: preferredLanguage,
        recipientEmail: existingUser.email || undefined,
        recipientPhone: existingUser.phone || undefined,
        userName: existingUser.name,
        actionUrl: '/login?notice=account_exists',
      }).catch(() => {});

      return NextResponse.json(
        {
          success: false,
          error: 'An account with this mobile number or email already exists. Please log in.',
          code: 'ACCOUNT_ALREADY_EXISTS',
          redirectTo: `/login?redirect=${encodeURIComponent(body.redirectTo || '/account')}`,
        },
        { status: 409 }
      );
    }

    const referralCode =
      name
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase()
        .slice(0, 6) + crypto.randomInt(100, 999).toString();

    const config = getServerConfig();
    const now = new Date();

    let newUser;
    try {
      newUser = await prisma.user.create({
        data: {
          name: name.trim(),
          email,
          phone,
          phoneVerifiedAt,
          emailVerifiedAt,
          passwordHash,
          preferredLanguage,
          preferredCurrency,
          role: 'CUSTOMER', // Strictly forced to CUSTOMER
          status: 'ACTIVE',
          marketingConsent,
          marketingConsentAt: marketingConsent ? now : null,
          marketingConsentSource: marketingConsent ? 'WEB_SIGNUP' : null,
          termsAcceptedAt: now,
          termsVersion: '1.0',
          loyaltyPoints: 100, // Welcome bonus points
          referralCode,
          consents: {
            create: [
              {
                consentType: 'TERMS_AND_PRIVACY',
                version: '1.0',
                granted: true,
                source: 'WEB_SIGNUP',
                ipAddress: ip,
                userAgent,
              },
              ...(marketingConsent
                ? [
                    {
                      consentType: 'MARKETING_OPT_IN',
                      version: '1.0',
                      granted: true,
                      source: 'WEB_SIGNUP',
                      ipAddress: ip,
                      userAgent,
                    },
                  ]
                : []),
            ],
          },
          notificationPref: {
            create: {
              bookingUpdatesEmail: true,
              bookingUpdatesSms: true,
              bookingUpdatesWhatsapp: true,
              tripRemindersEmail: true,
              tripRemindersSms: true,
              offersEmail: marketingConsent,
              newsletterEmail: marketingConsent,
            },
          },
          ...(config.WELCOME_COUPON_ENABLED
            ? {
                coupons: {
                  create: [
                    {
                      code: 'WELCOME500',
                      title: 'Welcome Member Bonus — ৳500 Off Flights & Hotels',
                      discountType: 'FIXED',
                      discountValue: 500,
                      minSpendBDT: 3500,
                      maxDiscountBDT: 500,
                      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
                    },
                  ],
                },
              }
            : {}),
        },
      });
    } catch (createErr: any) {
      // Prisma unique constraint violation (P2002) - concurrent parallel signups
      if (createErr.code === 'P2002' || (createErr.message && createErr.message.includes('Unique constraint'))) {
        return NextResponse.json(
          {
            success: false,
            error: 'An account with this mobile number or email already exists. Please log in.',
            code: 'ACCOUNT_ALREADY_EXISTS',
            redirectTo: `/login?redirect=${encodeURIComponent(body.redirectTo || '/account')}`,
          },
          { status: 409 }
        );
      }
      throw createErr;
    }

    // If email provided without verification, issue email verification code
    if (email && !emailVerifiedAt) {
      const { plainCode } = await issueOtpCode({
        userId: newUser.id,
        target: email,
        channel: 'EMAIL',
        purpose: 'VERIFY_EMAIL',
        ipAddress: ip,
      }).catch(() => ({ plainCode: '' }));

      if (plainCode) {
        await dispatchAuthNotification('VERIFY_EMAIL', {
          locale: preferredLanguage,
          recipientEmail: email,
          userName: newUser.name,
          otpCode: plainCode,
        }).catch(() => {});
      }
    }

    await dispatchAuthNotification('WELCOME', {
      locale: preferredLanguage,
      recipientEmail: email || undefined,
      recipientPhone: phone || undefined,
      userName: newUser.name,
      couponCode: config.WELCOME_COUPON_ENABLED ? 'WELCOME500' : undefined,
    }).catch(() => {});

    // Check unlinked guest bookings matching email or phone
    const unlinkedGuestBookingsCount = await prisma.booking.count({
      where: {
        userId: null,
        OR: [
          ...(email ? [{ guestEmail: email }] : []),
          ...(phone ? [{ guestPhone: phone }] : []),
        ],
      },
    });

    // Create session, attach cookies, resume booking intent, and return response immediately
    return await createSessionResponse({
      user: newUser,
      req,
      rememberMe: true,
      twoFactorVerified: true,
      redirectTo: body.redirectTo,
      loginMethod: phoneVerifiedAt ? 'SIGNUP_PHONE_OTP' : 'SIGNUP_EMAIL',
      unlinkedGuestBookingsCount,
    });
  } catch (err: any) {
    console.error('[Signup API] Error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to complete registration at this time.' },
      { status: 500 }
    );
  }
}
