import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { normalizeEmail, normalizePhone } from '@/lib/auth/validators';
import { evaluatePasswordStrength, hashPassword } from '@/lib/auth/password';
import { verifyOtpCode } from '@/lib/auth/otp';
import { hashToken } from '@/lib/crypto';
import { revokeAllUserSessions, clearSessionCookies } from '@/lib/auth/session';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const body = await req.json();
    const { identifier = '', otpCode, resetToken, newPassword, countryCode = '+880' } = body;

    const strength = evaluatePasswordStrength(newPassword || '');
    if (!strength.valid) {
      return NextResponse.json({ success: false, error: strength.feedback }, { status: 400 });
    }

    let user: any = null;

    if (resetToken) {
      const tokenHash = hashToken(`PWRESET:${resetToken}`);
      const record = await prisma.passwordResetToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired password reset token.' },
          { status: 400 }
        );
      }

      await prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      user = record.user;
    } else {
      const isEmail = identifier.includes('@');
      const normalized = isEmail
        ? normalizeEmail(identifier)
        : normalizePhone(identifier, countryCode).e164;

      if (!normalized || !otpCode) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired reset code.' },
          { status: 400 }
        );
      }

      const otpCheck = await verifyOtpCode({
        target: normalized,
        purpose: 'RESET_PASSWORD',
        code: otpCode,
      });

      if (!otpCheck.valid) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired reset code.' },
          { status: 400 }
        );
      }

      user = await prisma.user.findFirst({
        where: isEmail ? { email: normalized } : { phone: normalized },
      });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired reset code.' },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        failedLoginCount: 0,
        lockedUntil: null,
      },
    });

    // Invalidate ALL active sessions after password reset
    await revokeAllUserSessions(user.id);

    await dispatchAuthNotification('PASSWORD_CHANGED', {
      locale: user.preferredLanguage === 'bn' ? 'bn' : 'en',
      recipientEmail: user.email || undefined,
      recipientPhone: user.phone || undefined,
      userName: user.name,
    });

    await logSecurityEvent({
      userId: user.id,
      action: 'PASSWORD_RESET_COMPLETE',
      ipAddress: ip,
    });

    const res = NextResponse.json({
      success: true,
      message: 'Your password has been reset and all active sessions have been signed out.',
    });
    clearSessionCookies(res);
    return res;
  } catch (err: any) {
    console.error('[Password Reset API] Error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to reset password.' },
      { status: 500 }
    );
  }
}
