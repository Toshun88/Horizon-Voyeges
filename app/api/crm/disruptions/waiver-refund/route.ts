import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { bookingId, reason = 'Operator Schedule Cancellation / Weather Disruption' } = body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payments: true },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    if (booking.status === 'REFUNDED') {
      return NextResponse.json({ success: false, error: 'Booking is already refunded' }, { status: 400 });
    }

    const totalPaidBDT = booking.totalAmount;
    const totalPaidPaisa = booking.totalAmountPaisa || totalPaidBDT * 100;

    // Full 100% Waiver Refund (zero deduction)
    const refundCount = await prisma.refund.count();
    const refundNumber = `RF-DISRUPT-${new Date().getFullYear()}-${String(refundCount + 1).padStart(4, '0')}`;

    const refund = await prisma.refund.create({
      data: {
        refundReference: refundNumber,
        bookingId: booking.id,
        amountPaisa: totalPaidPaisa,
        deductionPaisa: 0, // 100% WAIVER
        reason,
        status: 'PROCESSED',
        approvedBy: 'Disruption Manager',
      },
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: 'REFUNDED',
        ticketingStatus: 'VOIDED',
      },
    });

    // Record Audit Log
    await prisma.auditLog.create({
      data: {
        action: 'WAIVER_REFUND_DISBURSED',
        actor: 'STAFF',
        entityType: 'BOOKING',
        entityId: booking.id,
        detailsJson: JSON.stringify({
          refundNumber,
          refundAmountBDT: totalPaidBDT,
          deductionBDT: 0,
          reason,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Full 100% waiver refund of ৳${totalPaidBDT.toLocaleString()} processed successfully for ${booking.bookingReference}!`,
      refundNumber,
      amount: totalPaidBDT,
    });
  } catch (error: any) {
    console.error('Error processing disruption waiver refund:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
