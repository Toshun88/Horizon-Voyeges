import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { verifyPassword } from '@/lib/auth/password';
import { verifyOtpCode } from '@/lib/auth/otp';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { password, otpCode } = body;
    const user = session.user;

    let verified = false;

    if (password && user.passwordHash) {
      verified = verifyPassword(password, user.passwordHash);
    } else if (otpCode) {
      const target = user.phone || user.email || '';
      const otpCheck = await verifyOtpCode({
        target,
        purpose: 'REAUTH',
        code: otpCode,
      });
      verified = otpCheck.valid;
    }

    if (!verified) {
      return NextResponse.json(
        { success: false, error: 'Re-authentication failed. Incorrect credentials.' },
        { status: 401 }
      );
    }

    await prisma.authSession.update({
      where: { id: session.id },
      data: { reauthenticatedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      reauthenticatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Re-authentication error' }, { status: 500 });
  }
}
