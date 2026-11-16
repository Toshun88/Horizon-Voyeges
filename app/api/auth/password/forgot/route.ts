import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { normalizeEmail, normalizePhone } from '@/lib/auth/validators';
import { checkRateLimit } from '@/lib/auth/rateLimiter';
import { hashToken } from '@/lib/crypto';
import { issueOtpCode, isDevMockOtpAllowed, DEV_MOCK_OTP } from '@/lib/auth/otp';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const body = await req.json();
    const rawIdentifier = (body.identifier || body.email || body.phone || '').trim();

    if (!rawIdentifier) {
      return NextResponse.json(
        { success: false, error: 'Please provide your registered email or mobile number.' },
        { status: 400 }
      );
    }

    const rateCheck = checkRateLimit('PASSWORD_RESET', `${ip}:${rawIdentifier.toLowerCase()}`);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Please wait ${rateCheck.retryAfterSeconds}s before requesting another password reset.`,
        },
        { status: 429 }
      );
    }

    const isEmail = rawIdentifier.includes('@');
    const normalized = isEmail
      ? normalizeEmail(rawIdentifier)
      : normalizePhone(rawIdentifier, body.countryCode || '+880').e164;

    const user = normalized
      ? await prisma.user.findFirst({
          where: isEmail ? { email: normalized } : { phone: normalized },
        })
      : null;

    if (user) {
      // Create 30-minute single-use hashed PasswordResetToken + 6-digit OTP
      const rawResetToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = hashToken(`PWRESET:${rawResetToken}`);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          ipAddress: ip,
          expiresAt,
        },
      });

      const { plainCode } = await issueOtpCode({
        userId: user.id,
        target: normalized,
        channel: isEmail ? 'EMAIL' : 'SMS',
        purpose: 'RESET_PASSWORD',
        ipAddress: ip,
      });

      await dispatchAuthNotification('PASSWORD_RESET', {
        locale: user.preferredLanguage === 'bn' ? 'bn' : 'en',
        recipientEmail: user.email || undefined,
        recipientPhone: user.phone || undefined,
        userName: user.name,
        otpCode: plainCode,
      });

      await logSecurityEvent({
        userId: user.id,
        action: 'PASSWORD_RESET_REQUEST',
        ipAddress: ip,
      });
    }

    // Generic response so attackers cannot determine whether an email/phone is registered
    return NextResponse.json({
      success: true,
      message:
        'If an account matches those details, we have sent a single-use password reset code valid for 30 minutes.',
      ...(isDevMockOtpAllowed() ? { devHint: `Development mock code: ${DEV_MOCK_OTP}` } : {}),
    });
  } catch (err: any) {
    console.error('[Forgot Password API] Error:', err.message);
    return NextResponse.json({
      success: true,
      message: 'If an account matches those details, we have sent a single-use password reset code.',
    });
  }
}
