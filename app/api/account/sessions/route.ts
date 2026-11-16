import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession, revokeSessionById, revokeAllUserSessions } from '@/lib/auth/session';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const sessions = await prisma.authSession.findMany({
      where: {
        userId: session.userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
    });

    const formatted = sessions.map((s) => ({
      id: s.id,
      deviceName: s.deviceName || 'Web Browser',
      browser: s.browser || 'Browser',
      os: s.os || 'OS',
      approxLocation: s.approxLocation || 'Dhaka, Bangladesh',
      lastActiveAt: s.lastActiveAt,
      createdAt: s.createdAt,
      isCurrent: s.id === session.id,
    }));

    return NextResponse.json({ success: true, sessions: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const revokeAll = searchParams.get('all') === 'true';
    const targetSessionId = searchParams.get('sessionId');

    if (revokeAll) {
      const count = await revokeAllUserSessions(session.userId, session.id);
      await logSecurityEvent({
        userId: session.userId,
        action: 'SESSION_REVOKED',
        details: { scope: 'ALL_OTHER_DEVICES', count },
      });
      return NextResponse.json({
        success: true,
        revokedCount: count,
        message: 'Signed out of all other active devices.',
      });
    }

    if (!targetSessionId) {
      return NextResponse.json({ success: false, error: 'sessionId is required' }, { status: 400 });
    }

    const revoked = await revokeSessionById(targetSessionId, session.userId);
    if (!revoked) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    await logSecurityEvent({
      userId: session.userId,
      action: 'SESSION_REVOKED',
      entityType: 'SESSION',
      entityId: targetSessionId,
    });

    return NextResponse.json({ success: true, message: 'Device signed out.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
