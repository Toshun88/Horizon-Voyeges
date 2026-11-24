import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TransportBookingEngine } from '@/services/transport/bookingEngine';
import { getTodayDateString } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const { bookingReference, reason } = await request.json();

    const booking = await prisma.booking.findUnique({
      where: { bookingReference },
      include: {
        items: true,
        payments: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found' }, { status: 404 });
    }

    if (booking.status === 'CANCELLED') {
      return NextResponse.json({ success: false, message: 'Booking is already cancelled.' }, { status: 400 });
    }

    let details: any = {};
    if (booking.items && booking.items[0]?.detailsJson) {
      try {
        details = JSON.parse(booking.items[0].detailsJson);
      } catch {}
    }

    const departureDateTime = `${details.journeyDate || getTodayDateString(0)}T${details.departureTime || '22:00'}:00`;

    // Calculate refund using official TransportRule
    const refundDetails = await TransportBookingEngine.calculateRefund({
      originalFare: booking.totalAmount,
      departureTime: departureDateTime,
      mode: 'BUS',
    });

    // Revert seats to AVAILABLE and update booking in a transaction
    await prisma.$transaction(async (tx) => {
      if (details.seats && Array.isArray(details.seats)) {
        await tx.transportSeat.updateMany({
          where: {
            bookingId: bookingReference,
          },
          data: {
            status: 'AVAILABLE',
            bookingId: null,
          },
        });
      }

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'CANCELLED',
          ticketingStatus: 'VOIDED',
        },
      });

      if (booking.payments.length > 0) {
        await tx.payment.updateMany({
          where: { bookingId: booking.id },
          data: {
            status: refundDetails.refundAmount > 0 ? 'REFUNDED' : 'PAID',
            refundAmount: refundDetails.refundAmount,
          },
        });
      }

      // Log to AuditLog
      await tx.auditLog.create({
        data: {
          action: 'TRANSPORT_BOOKING_CANCELLED',
          actor: 'USER',
          entityType: 'BOOKING',
          entityId: booking.id,
          detailsJson: JSON.stringify({
            bookingReference,
            refundDetails,
            reason: reason || 'Customer requested online cancellation',
          }),
        },
      });
    });

    return NextResponse.json({
      success: true,
      bookingReference,
      refundDetails,
      message: `Booking cancelled successfully. Refund of ৳${refundDetails.refundAmount} initiated after ${refundDetails.deductionPercent}% cancellation deduction.`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
