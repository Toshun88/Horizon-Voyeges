import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { SslCommerzPaymentAdapter } from '@/services/payments/sslcommerzAdapter';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const ref = searchParams.get('ref') || searchParams.get('pnr');
    const tranId = searchParams.get('tran_id');

    if (!ref && !tranId) {
      return NextResponse.json(
        { success: false, error: 'Reference or transaction ID required' },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findFirst({
      where: {
        OR: [
          ...(ref ? [{ bookingReference: ref.trim().toUpperCase() }] : []),
          ...(tranId ? [{ payments: { some: { transactionId: tranId } } }] : []),
        ],
      },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        items: true,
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
        tickets: true,
        receipts: true,
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    const latestPayment = booking.payments[0];

    // If payment is PENDING, attempt an active gateway transaction query to resolve it immediately
    if (latestPayment && latestPayment.status === 'PENDING' && latestPayment.transactionId) {
      const ssl = new SslCommerzPaymentAdapter();
      const queryRes: any = await ssl.queryTransaction(latestPayment.transactionId).catch(() => ({ found: false, status: 'ERROR', valId: undefined }));

      if (queryRes.found && (queryRes.status === 'VALID' || queryRes.status === 'VALIDATED') && queryRes.valId) {
        // Run full server validation
        const verifyRes = await ssl.verifyPayment(queryRes.valId);
        if (verifyRes.success && verifyRes.data) {
          const transitionRes = await PaymentStateMachine.transition({
            paymentId: latestPayment.id,
            targetStatus: 'PAID',
            reason: 'Resolved via status polling active gateway query',
            operator: 'SYSTEM',
            gatewayRef: queryRes.valId,
            valId: queryRes.valId,
            bankTranId: queryRes.bankTranId,
            cardType: verifyRes.data.card_type,
            rawPayload: queryRes.data,
          });

          if (transitionRes.success && !transitionRes.isIdempotent) {
            await DocumentGenerator.issueDocuments({ bookingId: booking.id }).catch(() => {});
          }

          // Reload booking
          const reloadedBooking = await prisma.booking.findUnique({
            where: { id: booking.id },
            include: { payments: true, items: true, tickets: true, receipts: true },
          });

          return NextResponse.json({
            success: true,
            status: 'PAID',
            bookingStatus: reloadedBooking?.status || 'PAID',
            paymentStatus: 'PAID',
            booking: reloadedBooking,
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      status: latestPayment?.status || booking.status,
      bookingStatus: booking.status,
      paymentStatus: latestPayment?.status || 'UNKNOWN',
      bookingReference: booking.bookingReference,
      bookingType: booking.bookingType,
      totalAmount: booking.totalAmount,
      currency: booking.currency,
      holdExpiresAt: booking.holdExpiresAt?.toISOString(),
      ticketIssued: booking.tickets.length > 0,
      tickets: booking.tickets,
      receipts: booking.receipts,
      booking,
    });
  } catch (err: any) {
    console.error('[Payment Status API Error]:', err.message);
    return NextResponse.json(
      { success: false, error: 'Internal server error checking payment status' },
      { status: 500 }
    );
  }
}
