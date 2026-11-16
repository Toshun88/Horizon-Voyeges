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
    const dateStr = searchParams.get('date') || new Date().toISOString().slice(0, 10);
    const format = searchParams.get('format') || 'json';

    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    // 1. Fetch all CounterSales for the date
    const sales = await prisma.counterSale.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        booking: true,
        shift: {
          include: { counter: true, branch: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Fetch all Shifts active or closed on this date
    const shifts = await prisma.shift.findMany({
      where: {
        openedAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        counter: true,
        branch: true,
        cashDrawerCounts: true,
      },
    });

    // 3. Fetch all Refunds on this date
    const refunds = await prisma.refund.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        booking: true,
      },
    });

    // Aggregations
    let grossSalesPaisa = 0;
    let netSalesPaisa = 0;
    let totalCashReceivedPaisa = 0;
    let totalNonCashPaisa = 0;
    let completedCount = 0;
    let voidedCount = 0;
    let refundCount = refunds.length;
    let totalRefundsPaisa = 0;

    for (const r of refunds) {
      totalRefundsPaisa += r.amountPaisa;
    }

    const byProduct: Record<string, { count: number; totalPaisa: number }> = {
      BUS: { count: 0, totalPaisa: 0 },
      LAUNCH: { count: 0, totalPaisa: 0 },
      TRAIN: { count: 0, totalPaisa: 0 },
      FLIGHT: { count: 0, totalPaisa: 0 },
      HOTEL: { count: 0, totalPaisa: 0 },
      PACKAGE: { count: 0, totalPaisa: 0 },
      VISA: { count: 0, totalPaisa: 0 },
      OTHER: { count: 0, totalPaisa: 0 },
    };

    const byPaymentMethod: Record<string, { count: number; totalPaisa: number }> = {
      CASH: { count: 0, totalPaisa: 0 },
      BKASH_QR: { count: 0, totalPaisa: 0 },
      NAGAD_QR: { count: 0, totalPaisa: 0 },
      CARD_POS: { count: 0, totalPaisa: 0 },
      BANK_TRANSFER: { count: 0, totalPaisa: 0 },
      SPLIT: { count: 0, totalPaisa: 0 },
      CREDIT: { count: 0, totalPaisa: 0 },
    };

    const byStaff: Record<string, { name: string; salesCount: number; totalPaisa: number }> = {};

    for (const s of sales) {
      if (s.status === 'COMPLETED') {
        completedCount++;
        const pType = (s.booking.bookingType || 'OTHER').toUpperCase();
        const amt = s.booking.totalAmountPaisa > 0 ? s.booking.totalAmountPaisa : s.booking.totalAmount * 100;

        if (byProduct[pType]) {
          byProduct[pType].count++;
          byProduct[pType].totalPaisa += amt;
        } else {
          byProduct.OTHER.count++;
          byProduct.OTHER.totalPaisa += amt;
        }

        const tender = s.paymentMethod || 'CASH';
        if (byPaymentMethod[tender]) {
          byPaymentMethod[tender].count++;
          byPaymentMethod[tender].totalPaisa += amt;
        }

        if (!byStaff[s.staffId]) {
          byStaff[s.staffId] = { name: s.customerName || 'Staff Agent', salesCount: 0, totalPaisa: 0 };
        }
        byStaff[s.staffId].salesCount++;
        byStaff[s.staffId].totalPaisa += amt;

        grossSalesPaisa += amt;
        if (tender === 'CASH') {
          totalCashReceivedPaisa += amt;
        } else {
          totalNonCashPaisa += amt;
        }
      } else if (s.status === 'VOIDED') {
        voidedCount++;
      }
    }

    netSalesPaisa = Math.max(0, grossSalesPaisa - totalRefundsPaisa);

    // Calculate current live cash in drawers
    let currentCashInDrawersPaisa = 0;
    for (const sh of shifts) {
      currentCashInDrawersPaisa += sh.status === 'CLOSED' ? sh.countedCashPaisa || 0 : sh.expectedCashPaisa;
    }

    if (format === 'csv') {
      let csv = 'Sale Number,Booking Ref,Vertical,Payment Method,Amount BDT,Status,Staff ID,Date\n';
      for (const s of sales) {
        const amt = s.booking.totalAmountPaisa / 100;
        csv += `"${s.saleNumber}","${s.booking.bookingReference}","${s.booking.bookingType}","${s.paymentMethod}",${amt},"${s.status}","${s.staffId}","${s.createdAt.toISOString()}"\n`;
      }
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="counter_report_${dateStr}.csv"`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        date: dateStr,
        metrics: {
          grossSalesBDT: grossSalesPaisa / 100,
          grossSalesPaisa,
          netSalesBDT: netSalesPaisa / 100,
          netSalesPaisa,
          totalRefundsBDT: totalRefundsPaisa / 100,
          totalRefundsPaisa,
          totalCashReceivedBDT: totalCashReceivedPaisa / 100,
          totalNonCashBDT: totalNonCashPaisa / 100,
          currentCashInDrawersBDT: currentCashInDrawersPaisa / 100,
          completedCount,
          voidedCount,
          refundCount,
          totalShiftsCount: shifts.length,
          openShiftsCount: shifts.filter((s) => s.status === 'OPEN').length,
        },
        byProduct,
        byPaymentMethod,
        byStaff,
        shifts: shifts.map((sh) => ({
          id: sh.id,
          branchName: sh.branch.name,
          counterCode: sh.counter.code,
          status: sh.status,
          openedAt: sh.openedAt,
          closedAt: sh.closedAt,
          openingCashBDT: sh.openingCashPaisa / 100,
          expectedCashBDT: sh.expectedCashPaisa / 100,
          countedCashBDT: sh.countedCashPaisa !== null ? sh.countedCashPaisa / 100 : null,
          varianceBDT: sh.variancePaisa !== null ? sh.variancePaisa / 100 : null,
          varianceReason: sh.varianceReason,
        })),
        recentSales: sales.slice(0, 30).map((s) => ({
          saleNumber: s.saleNumber,
          bookingReference: s.booking.bookingReference,
          bookingType: s.booking.bookingType,
          paymentMethod: s.paymentMethod,
          amountBDT: s.booking.totalAmountPaisa / 100,
          customerName: s.customerName || s.booking.guestName,
          customerPhone: s.customerPhone || s.booking.guestPhone,
          status: s.status,
          createdAt: s.createdAt,
        })),
      },
    });
  } catch (error: any) {
    console.error('Error generating daily counter report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
