import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession, revokeAllUserSessions } from '@/lib/auth/session';
import { verifyPassword, evaluatePasswordStrength, hashPassword } from '@/lib/auth/password';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { currentPassword, newPassword } = body;

    if (session.user.passwordHash) {
      if (!currentPassword || !verifyPassword(currentPassword, session.user.passwordHash)) {
        return NextResponse.json(
          { success: false, error: 'Current password is incorrect.' },
          { status: 400 }
        );
      }
    }

    const strength = evaluatePasswordStrength(newPassword || '');
    if (!strength.valid) {
      return NextResponse.json({ success: false, error: strength.feedback }, { status: 400 });
    }

    const passwordHash = hashPassword(newPassword);

    await prisma.user.update({
      where: { id: session.userId },
      data: { passwordHash },
    });

    // Revoke all other sessions except the current one
    await revokeAllUserSessions(session.userId, session.id);

    await dispatchAuthNotification('PASSWORD_CHANGED', {
      locale: session.user.preferredLanguage === 'bn' ? 'bn' : 'en',
      recipientEmail: session.user.email || undefined,
      recipientPhone: session.user.phone || undefined,
      userName: session.user.name,
    });

    await logSecurityEvent({
      userId: session.userId,
      action: 'PASSWORD_CHANGED',
    });

    return NextResponse.json({
      success: true,
      message: 'Password updated and all other devices signed out.',
    });
  } catch (err: any) {
    console.error('[Change Password API] Error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to change password' }, { status: 500 });
  }
}
