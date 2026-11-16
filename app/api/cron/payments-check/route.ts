import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { SslCommerzPaymentAdapter } from '@/services/payments/sslcommerzAdapter';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET(req: NextRequest) {
  try {
    const config = getServerConfig();
    const ssl = new SslCommerzPaymentAdapter();

    // Query pending/initiated payments in the last 60 minutes
    const sixtyMinutesAgo = new Date(Date.now() - 60 * 60 * 1000);
    const pendingPayments = await prisma.payment.findMany({
      where: {
        status: { in: ['INITIATED', 'PENDING'] },
        gatewayName: 'SSLCOMMERZ',
        createdAt: { gte: sixtyMinutesAgo },
      },
      include: {
        booking: true,
      },
      take: 50,
    });

    let resolvedPaid = 0;
    let resolvedFailed = 0;
    let expiredCount = 0;

    for (const payment of pendingPayments) {
      const tranId = payment.transactionId;
      if (!tranId) continue;

      // Check if booking hold has expired (> 30 mins)
      const isHoldExpired =
        payment.booking.holdExpiresAt && new Date() > new Date(payment.booking.holdExpiresAt);

      try {
        // Query gateway transaction status
        const queryRes = await ssl.queryTransaction(tranId);

        if (queryRes.found && (queryRes.status === 'VALID' || queryRes.status === 'VALIDATED')) {
          const valId = queryRes.data?.val_id || payment.valId;

          // Double check server-to-server validation
          const valRes = valId ? await ssl.verifyPayment(valId) : { success: true, data: queryRes.data };

          if (valRes.success && valRes.data) {
            const validatedAmountBDT = parseFloat(valRes.data.amount || '0');
            const validatedPaisa = Math.round(validatedAmountBDT * 100);
            const expectedPaisa =
              payment.amountPaisa > 0 ? payment.amountPaisa : Math.round(payment.amount * 100);

            if (validatedPaisa === expectedPaisa && valRes.data.currency === 'BDT') {
              await PaymentStateMachine.transition({
                paymentId: payment.id,
                targetStatus: 'PAID',
                reason: 'Resolved automatically by background payments watchdog via SSLCommerz Query API',
                operator: 'SYSTEM',
                valId: valId || undefined,
                bankTranId: valRes.data.bank_tran_id,
                cardType: valRes.data.card_type,
              });

              // Issue documents
              await DocumentGenerator.issueDocuments({
                bookingId: payment.bookingId,
                operator: 'SYSTEM',
              });

              resolvedPaid++;
              continue;
            }
          }
        } else if (queryRes.found && (queryRes.status === 'FAILED' || queryRes.status === 'CANCELLED')) {
          await PaymentStateMachine.transition({
            paymentId: payment.id,
            targetStatus: queryRes.status === 'FAILED' ? 'FAILED' : 'CANCELLED',
            reason: `Gateway reported transaction status: ${queryRes.status}`,
            operator: 'SYSTEM',
          });
          resolvedFailed++;
          continue;
        }

        // If hold expired and gateway has no record or pending, expire the hold
        if (isHoldExpired) {
          await PaymentStateMachine.transition({
            paymentId: payment.id,
            targetStatus: 'EXPIRED',
            reason: 'Booking hold expired without completed gateway payment',
            operator: 'SYSTEM',
          });

          await prisma.booking.update({
            where: { id: payment.bookingId },
            data: { status: 'CANCELLED' },
          });

          expiredCount++;
        }
      } catch (checkErr: any) {
        console.warn(`[Watchdog] Error checking tranId ${tranId}:`, checkErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      processed: pendingPayments.length,
      resolvedPaid,
      resolvedFailed,
      expiredCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[PaymentsWatchdog] Cron check error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
