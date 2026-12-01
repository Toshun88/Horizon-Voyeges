import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { RefundEngine } from '@/services/refund/refundEngine';

function normalizePhone(val?: string | null): string {
  return (val || '').replace(/[^0-9]/g, '').slice(-10);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const bookingReference = String(body?.bookingReference || '').trim().toUpperCase();
    const contact = String(body?.contact || '').trim();
    const reason = String(body?.reason || 'Customer requested cancellation').trim();

    if (!bookingReference) {
      return NextResponse.json({ success: false, error: 'Booking reference (PNR) is required.' }, { status: 400 });
    }

    const session = await getCurrentSession(req).catch(() => null);
    const booking = await prisma.booking.findFirst({
      where: { bookingReference },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found.' }, { status: 404 });
    }

    // Verify authorization: either logged-in booking owner OR matching guestEmail / guestPhone
    const isOwner = Boolean(session?.userId && booking.userId === session.userId);
    const contactLower = contact.toLowerCase();
    const matchesEmail = Boolean(contactLower && booking.guestEmail.toLowerCase() === contactLower);
    const matchesPhone = Boolean(
      contact && normalizePhone(contact).length >= 8 && normalizePhone(contact) === normalizePhone(booking.guestPhone)
    );

    if (!isOwner && !matchesEmail && !matchesPhone) {
      return NextResponse.json(
        {
          success: false,
          error: 'Verification failed. Enter the email address or mobile number used for this booking.',
        },
        { status: 403 }
      );
    }

    const result = await RefundEngine.cancelAndRefundBooking({
      bookingId: booking.id,
      reason,
      operator: session?.user?.email || booking.guestEmail || 'USER',
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error || result.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, refund: result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Cancellation failed' }, { status: 500 });
  }
}
