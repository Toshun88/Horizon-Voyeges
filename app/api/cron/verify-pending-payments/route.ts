import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { CompositePaymentProvider } from '@/services/payments/compositePaymentProvider';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Find pending online payments created more than 15 mins ago
    const pendingPayments = await prisma.payment.findMany({
      where: {
        status: 'PENDING',
        gatewayName: { not: 'OFFICE' },
        createdAt: { lt: fifteenMinutesAgo },
      },
      include: { booking: true },
      take: 50,
    });

    const paymentProvider = new CompositePaymentProvider();
    const results = [];

    for (const payment of pendingPayments) {
      try {
        const verifyRes = await paymentProvider.verifyPayment(payment.transactionId);

        if (verifyRes.success && verifyRes.status === 'PAID') {
          await PaymentStateMachine.transition({
            paymentId: payment.id,
            targetStatus: 'PAID',
            reason: 'Reconciliation cron auto-resolved verified payment',
            operator: 'SYSTEM',
            gatewayRef: verifyRes.gatewayRef,
          });
          results.push({ id: payment.id, status: 'RESOLVED_PAID' });
        } else if (payment.createdAt < oneDayAgo) {
          // Stale pending payment older than 24 hours -> EXPIRED
          await PaymentStateMachine.transition({
            paymentId: payment.id,
            targetStatus: 'EXPIRED',
            reason: 'Payment session expired without completion',
            operator: 'SYSTEM',
          });
          results.push({ id: payment.id, status: 'EXPIRED' });
        }
      } catch (e: any) {
        results.push({ id: payment.id, status: 'ERROR', error: e.message });
      }
    }

    return NextResponse.json({
      success: true,
      processedCount: pendingPayments.length,
      results,
    });
  } catch (error: any) {
    console.error('[VerifyPendingCron] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
