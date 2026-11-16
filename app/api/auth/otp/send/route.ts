import { NextRequest, NextResponse } from 'next/server';
import { otpRequestSchema, normalizePhone, normalizeEmail } from '@/lib/auth/validators';
import { checkRateLimit } from '@/lib/auth/rateLimiter';
import { issueOtpCode, isDevMockOtpAllowed, DEV_MOCK_OTP } from '@/lib/auth/otp';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const body = await req.json();

    if (body.honeypot) {
      return NextResponse.json({
        success: true,
        message: 'If the details are valid, a verification code has been sent.',
      });
    }

    const parsed = otpRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Invalid request' },
        { status: 400 }
      );
    }

    const { target, countryCode, channel, purpose } = parsed.data;
    const isEmail = target.includes('@');
    let normalizedTarget = '';

    if (isEmail) {
      normalizedTarget = normalizeEmail(target);
      if (!normalizedTarget || !normalizedTarget.includes('@')) {
        return NextResponse.json({ success: false, error: 'Enter a valid email address' }, { status: 400 });
      }
    } else {
      const phoneRes = normalizePhone(target, countryCode);
      if (!phoneRes.valid) {
        return NextResponse.json({ success: false, error: phoneRes.error }, { status: 400 });
      }
      normalizedTarget = phoneRes.e164;
    }

    // Rate limit checks: 60s cooldown + daily phone + daily IP
    const cooldownCheck = checkRateLimit('OTP_COOLDOWN', normalizedTarget);
    if (!cooldownCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Please wait ${cooldownCheck.retryAfterSeconds}s before requesting another code.`,
          retryAfterSeconds: cooldownCheck.retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    const dailyPhoneCheck = checkRateLimit('OTP_DAILY_PHONE', normalizedTarget);
    const dailyIpCheck = checkRateLimit('OTP_DAILY_IP', ip);
    if (!dailyPhoneCheck.allowed || !dailyIpCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Daily OTP limit reached. Please try again later or contact support.',
          requiresCaptcha: true,
        },
        { status: 429 }
      );
    }

    const { plainCode, expiresAt } = await issueOtpCode({
      target: normalizedTarget,
      channel: isEmail ? 'EMAIL' : channel,
      purpose,
      ipAddress: ip,
    });

    await dispatchAuthNotification(isEmail ? 'VERIFY_EMAIL' : 'OTP_SMS', {
      locale: body.locale === 'bn' ? 'bn' : 'en',
      recipientEmail: isEmail ? normalizedTarget : undefined,
      recipientPhone: !isEmail ? normalizedTarget : undefined,
      otpCode: plainCode,
    });

    await logSecurityEvent({
      action: 'OTP_ISSUED',
      details: { purpose, channel: isEmail ? 'EMAIL' : channel, targetMasked: normalizedTarget.slice(0, 4) + '****' },
      ipAddress: ip,
    });

    const devMockEnabled = isDevMockOtpAllowed();

    // Generic response that never reveals whether the phone/email is already registered
    return NextResponse.json({
      success: true,
      message: 'If the details are valid, a 6-digit verification code has been sent.',
      expiresAt: expiresAt.toISOString(),
      cooldownSeconds: 60,
      requiresCaptcha: dailyPhoneCheck.requiresCaptcha || dailyIpCheck.requiresCaptcha,
      ...(devMockEnabled ? { devHint: `Development mode active: mock OTP ${DEV_MOCK_OTP} is enabled` } : {}),
    });
  } catch (err: any) {
    console.error('[OTP Send API] Error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to process request' }, { status: 500 });
  }
}
