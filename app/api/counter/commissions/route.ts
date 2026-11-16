import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { verifySupervisorPin } from '@/lib/counter/counterService';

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
    const month = searchParams.get('month') || new Date().toISOString().slice(0, 7);
    const staffId = session.user.role === 'ADMIN' ? searchParams.get('staffId') || session.userId : session.userId;

    const commissions = await prisma.commissionRecord.findMany({
      where: {
        staffId,
        payoutMonth: month,
      },
      include: {
        counterSale: {
          include: { booking: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let totalCommissionPaisa = 0;
    let totalBaseSalesPaisa = 0;
    let pendingCount = 0;
    let approvedCount = 0;

    const byProduct: Record<string, { count: number; commissionPaisa: number; salesPaisa: number }> = {};

    for (const c of commissions) {
      totalCommissionPaisa += c.commissionPaisa;
      totalBaseSalesPaisa += c.baseAmountPaisa;

      if (c.status === 'PENDING') pendingCount++;
      if (c.status === 'APPROVED' || c.status === 'PAID') approvedCount++;

      if (!byProduct[c.productType]) {
        byProduct[c.productType] = { count: 0, commissionPaisa: 0, salesPaisa: 0 };
      }
      byProduct[c.productType].count++;
      byProduct[c.productType].commissionPaisa += c.commissionPaisa;
      byProduct[c.productType].salesPaisa += c.baseAmountPaisa;
    }

    return NextResponse.json({
      success: true,
      data: {
        month,
        staffId,
        totals: {
          totalCommissionBDT: totalCommissionPaisa / 100,
          totalBaseSalesBDT: totalBaseSalesPaisa / 100,
          totalRecords: commissions.length,
          pendingCount,
          approvedCount,
        },
        byProduct,
        records: commissions.map((c) => ({
          id: c.id,
          saleNumber: c.counterSale.saleNumber,
          bookingReference: c.counterSale.booking.bookingReference,
          productType: c.productType,
          baseAmountBDT: c.baseAmountPaisa / 100,
          ratePercent: c.ratePercent,
          commissionBDT: c.commissionPaisa / 100,
          status: c.status,
          createdAt: c.createdAt,
        })),
      },
    });
  } catch (error: any) {
    console.error('Error fetching commission statement:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin role required for commission approval' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { month, staffId, supervisorPin } = body;

    if (!month || !staffId) {
      return NextResponse.json({ success: false, error: 'Month and staff ID are required' }, { status: 400 });
    }

    if (supervisorPin) {
      const check = await verifySupervisorPin(supervisorPin, 'ADMIN');
      if (!check.valid) {
        return NextResponse.json({ success: false, error: 'Supervisor authentication failed' }, { status: 403 });
      }
    }

    const result = await prisma.commissionRecord.updateMany({
      where: {
        staffId,
        payoutMonth: month,
        status: 'PENDING',
      },
      data: {
        status: 'APPROVED',
        approvedById: session.userId,
        approvedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Approved ${result.count} commission entries for month ${month}`,
    });
  } catch (error: any) {
    console.error('Error approving commissions:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
