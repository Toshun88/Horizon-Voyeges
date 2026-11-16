import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const shift = await prisma.shift.findUnique({
      where: { id },
      include: {
        counter: true,
        branch: true,
        cashDrawerCounts: true,
        counterSales: {
          include: {
            booking: {
              include: {
                items: true,
              },
            },
          },
        },
        cashEntries: true,
      },
    });

    if (!shift) {
      return NextResponse.json({ success: false, error: 'Shift not found' }, { status: 404 });
    }

    // Role check: staff can only see their own shift unless ADMIN
    if (shift.staffId !== session.userId && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: You can only view reports for your own shift' },
        { status: 403 }
      );
    }

    const staffUser = await prisma.user.findUnique({
      where: { id: shift.staffId },
      select: { name: true, email: true },
    });

    let supervisorUser: any = null;
    if (shift.supervisorApproverId) {
      supervisorUser = await prisma.user.findUnique({
        where: { id: shift.supervisorApproverId },
        select: { name: true, email: true },
      });
    }

    // Aggregate sales by vertical
    const verticalBreakdown: Record<string, { count: number; totalPaisa: number }> = {
      BUS: { count: 0, totalPaisa: 0 },
      LAUNCH: { count: 0, totalPaisa: 0 },
      TRAIN: { count: 0, totalPaisa: 0 },
      FLIGHT: { count: 0, totalPaisa: 0 },
      HOTEL: { count: 0, totalPaisa: 0 },
      PACKAGE: { count: 0, totalPaisa: 0 },
      VISA: { count: 0, totalPaisa: 0 },
      OTHER: { count: 0, totalPaisa: 0 },
    };

    // Aggregate sales by tender
    const tenderBreakdown: Record<string, { count: number; totalPaisa: number }> = {
      CASH: { count: 0, totalPaisa: 0 },
      BKASH_QR: { count: 0, totalPaisa: 0 },
      NAGAD_QR: { count: 0, totalPaisa: 0 },
      CARD_POS: { count: 0, totalPaisa: 0 },
      BANK_TRANSFER: { count: 0, totalPaisa: 0 },
      SPLIT: { count: 0, totalPaisa: 0 },
      CREDIT: { count: 0, totalPaisa: 0 },
    };

    let totalSalesPaisa = 0;
    let cashSalesPaisa = 0;
    let nonCashSalesPaisa = 0;
    let completedCount = 0;
    let voidedCount = 0;

    for (const sale of shift.counterSales) {
      if (sale.status === 'COMPLETED') {
        completedCount++;
        const pType = (sale.booking.bookingType || 'OTHER').toUpperCase();
        const amt = sale.booking.totalAmountPaisa > 0 ? sale.booking.totalAmountPaisa : sale.booking.totalAmount * 100;

        if (verticalBreakdown[pType]) {
          verticalBreakdown[pType].count++;
          verticalBreakdown[pType].totalPaisa += amt;
        } else {
          verticalBreakdown.OTHER.count++;
          verticalBreakdown.OTHER.totalPaisa += amt;
        }

        const tender = sale.paymentMethod || 'CASH';
        if (tenderBreakdown[tender]) {
          tenderBreakdown[tender].count++;
          tenderBreakdown[tender].totalPaisa += amt;
        }

        totalSalesPaisa += amt;
        if (tender === 'CASH') {
          cashSalesPaisa += amt;
        } else {
          nonCashSalesPaisa += amt;
        }
      } else if (sale.status === 'VOIDED') {
        voidedCount++;
      }
    }

    // Cash entries
    let floatInPaisa = 0;
    let cashDropsPaisa = 0;
    let cashRefundsPaisa = 0;

    for (const entry of shift.cashEntries) {
      if (entry.type === 'FLOAT_IN' && entry.amountPaisa !== shift.openingCashPaisa) {
        floatInPaisa += entry.amountPaisa;
      } else if (entry.type === 'DROP_OUT') {
        cashDropsPaisa += entry.amountPaisa;
      } else if (entry.type === 'REFUND_OUT') {
        cashRefundsPaisa += entry.amountPaisa;
      }
    }

    const openingCount = shift.cashDrawerCounts.find((c) => c.phase === 'OPENING');
    const closingCount = shift.cashDrawerCounts.find((c) => c.phase === 'CLOSING');

    return NextResponse.json({
      success: true,
      data: {
        shiftId: shift.id,
        status: shift.status,
        branch: shift.branch,
        counter: shift.counter,
        staff: staffUser,
        supervisor: supervisorUser,
        openedAt: shift.openedAt,
        closedAt: shift.closedAt,
        varianceReason: shift.varianceReason,
        closingNotes: shift.closingNotes,
        openingCashPaisa: shift.openingCashPaisa,
        expectedCashPaisa: shift.expectedCashPaisa,
        countedCashPaisa: shift.countedCashPaisa,
        variancePaisa: shift.variancePaisa,
        totals: {
          totalSalesPaisa,
          cashSalesPaisa,
          nonCashSalesPaisa,
          completedCount,
          voidedCount,
          floatInPaisa,
          cashDropsPaisa,
          cashRefundsPaisa,
        },
        verticalBreakdown,
        tenderBreakdown,
        openingCount,
        closingCount,
        recentSales: shift.counterSales.slice(-20).map((s) => ({
          saleNumber: s.saleNumber,
          bookingRef: s.booking.bookingReference,
          type: s.booking.bookingType,
          method: s.paymentMethod,
          amountPaisa: s.booking.totalAmountPaisa,
          customerName: s.customerName || s.booking.guestName,
          status: s.status,
          createdAt: s.createdAt,
        })),
      },
    });
  } catch (error: any) {
    console.error('Error fetching shift report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
