import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action') || undefined;
    const limit = Math.min(100, Math.max(10, Number(searchParams.get('limit')) || 30));

    const events = await prisma.auditLog.findMany({
      where: {
        action: action
          ? { equals: action }
          : { in: ['TICKET_REPRINT', 'SALE_VOID', 'REFUND_TRIGGERED', 'CORPORATE_PAYMENT_COLLECTED', 'ADMIN_OVERRIDE'] },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({
      success: true,
      events: events.map((e) => {
        let details: any = {};
        try {
          details = JSON.parse(e.detailsJson);
        } catch {
          details = { raw: e.detailsJson };
        }
        return {
          id: e.id,
          action: e.action,
          actor: e.actor,
          entityType: e.entityType,
          entityId: e.entityId,
          severity: e.severity,
          createdAt: e.createdAt,
          details,
        };
      }),
    });
  } catch (error: any) {
    console.error('Error fetching counter audit log:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
