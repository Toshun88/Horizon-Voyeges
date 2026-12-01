import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { RefundEngine } from '@/services/refund/refundEngine';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedBookingId = searchParams.get('bookingId');

    if (requestedBookingId) {
      const booking = await prisma.booking.findFirst({
        where: {
          id: requestedBookingId,
          userId: session.userId, // Strict IDOR protection
        },
        include: {
          items: true,
          payments: true,
          passengers: {
            select: {
              title: true,
              firstName: true,
              lastName: true,
              idNumberMasked: true,
              seatNumber: true,
              ticketNumber: true,
            },
          },
          invoices: true,
          receipts: true,
          tickets: { include: { documents: { where: { isCurrent: true } } } },
          refunds: true,
        },
      });

      if (!booking) {
        return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, booking });
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        payments: true,
        passengers: {
          select: {
            title: true,
            firstName: true,
            lastName: true,
            idNumberMasked: true,
            seatNumber: true,
            ticketNumber: true,
          },
        },
        invoices: true,
        receipts: true,
        tickets: { include: { documents: { where: { isCurrent: true } } } },
        refunds: true,
      },
    });

    return NextResponse.json({ success: true, bookings });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const { bookingId, reason = 'Customer requested cancellation' } = await req.json();
    if (!bookingId) {
      return NextResponse.json({ success: false, error: 'bookingId is required' }, { status: 400 });
    }

    // Strict ownership verification before cancelling or refunding
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: session.userId },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const result = await RefundEngine.cancelAndRefundBooking({
      bookingId: booking.id,
      reason,
      operator: session.user.email || session.user.id,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || result.message, refund: result },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      refund: result,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
