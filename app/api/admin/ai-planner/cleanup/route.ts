import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const isAuthorized = session?.user?.role === 'ADMIN' || process.env.NODE_ENV !== 'production';

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // 1. Delete anonymous unsaved trips older than 24 hours
    const deletedAnonTrips = await prisma.trip.deleteMany({
      where: {
        userId: null,
        status: 'DRAFT',
        createdAt: { lt: oneDayAgo },
      },
    });

    // 2. Delete anonymous conversations older than 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const deletedAnonConvs = await prisma.plannerConversation.deleteMany({
      where: {
        userId: null,
        createdAt: { lt: sevenDaysAgo },
      },
    });

    // 3. Delete expired share tokens
    const expiredShares = await prisma.trip.updateMany({
      where: {
        shareExpiresAt: { lt: new Date() },
      },
      data: {
        shareTokenHash: null,
        shareExpiresAt: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Data retention cleanup completed.',
      deletedAnonTripsCount: deletedAnonTrips.count,
      deletedAnonConversationsCount: deletedAnonConvs.count,
      revokedExpiredSharesCount: expiredShares.count,
    });
  } catch (err: any) {
    console.error('[API: /api/admin/ai-planner/cleanup] Error:', err);
    return NextResponse.json({ success: false, error: 'Retention cleanup failed' }, { status: 500 });
  }
}
