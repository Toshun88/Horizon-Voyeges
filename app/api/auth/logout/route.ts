import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, clearSessionCookies } from '@/lib/auth/session';
import prisma from '@/lib/prisma';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (session) {
      await prisma.authSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });

      await logSecurityEvent({
        userId: session.userId,
        action: 'LOGOUT',
        entityType: 'SESSION',
        entityId: session.id,
      });
    }

    const res = NextResponse.json({ success: true });
    clearSessionCookies(res);
    return res;
  } catch {
    const res = NextResponse.json({ success: true });
    clearSessionCookies(res);
    return res;
  }
}
