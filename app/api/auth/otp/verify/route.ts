import { NextRequest, NextResponse } from 'next/server';
import { normalizePhone, normalizeEmail } from '@/lib/auth/validators';
import { verifyOtpCode } from '@/lib/auth/otp';
import { issueSignupTicket } from '@/lib/auth/signupTicket';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const body = await req.json();
    const { target, code, countryCode, purpose = 'SIGNUP' } = body;

    if (!target || !code) {
      return NextResponse.json(
        { success: false, error: 'Target and verification code are required.' },
        { status: 400 }
      );
    }

    const isEmail = target.includes('@');
    let normalizedTarget = '';

    if (isEmail) {
      normalizedTarget = normalizeEmail(target);
      if (!normalizedTarget || !normalizedTarget.includes('@')) {
        return NextResponse.json(
          { success: false, error: 'Enter a valid email address.' },
          { status: 400 }
        );
      }
    } else {
      const phoneRes = normalizePhone(target, countryCode);
      if (!phoneRes.valid || !phoneRes.e164) {
        return NextResponse.json(
          { success: false, error: phoneRes.error || 'Enter a valid mobile number.' },
          { status: 400 }
        );
      }
      normalizedTarget = phoneRes.e164;
    }

    const verification = await verifyOtpCode({
      target: normalizedTarget,
      purpose,
      code,
    });

    if (!verification.valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired verification code. Please request a new code.' },
        { status: 400 }
      );
    }

    let signupTicketData: { signupTicket: string; expiresAt: Date } | null = null;
    if (purpose === 'SIGNUP') {
      signupTicketData = await issueSignupTicket({
        identifier: normalizedTarget,
        targetType: isEmail ? 'EMAIL' : 'PHONE',
      });
    }

    await logSecurityEvent({
      action: 'OTP_VERIFIED',
      details: {
        purpose,
        targetMasked: normalizedTarget.slice(0, 4) + '****',
        hasTicket: !!signupTicketData,
      },
      ipAddress: ip,
    });

    return NextResponse.json({
      success: true,
      verified: true,
      identifier: normalizedTarget,
      signupTicket: signupTicketData?.signupTicket,
      ticketExpiresAt: signupTicketData?.expiresAt.toISOString(),
      message: 'Verification successful.',
    });
  } catch (err: any) {
    console.error('[OTP Verify API] Error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to verify code at this time.' },
      { status: 500 }
    );
  }
}
