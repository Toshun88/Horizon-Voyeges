import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { getServerConfig } from '@/lib/serverConfig';

export async function POST(req: NextRequest) {
  const config = getServerConfig();

  try {
    const formData = await req.formData();
    const payload: Record<string, string> = {};
    formData.forEach((value, key) => {
      payload[key] = value.toString();
    });

    const {
      tran_id,
      error,
      failedreason,
      value_a: bookingReference,
      value_b: paymentIdFromGateway,
    } = payload;

    const reason = failedreason || error || 'Payment failed or declined by issuing bank';

    if (tran_id) {
      const payment = await prisma.payment.findFirst({
        where: {
          OR: [
            { transactionId: tran_id },
            ...(paymentIdFromGateway ? [{ id: paymentIdFromGateway }] : []),
            ...(bookingReference ? [{ booking: { bookingReference } }] : []),
          ],
        },
        include: { booking: true },
      });

      if (payment && payment.status !== 'PAID') {
        await PaymentStateMachine.transition({
          paymentId: payment.id,
          targetStatus: 'FAILED',
          reason,
          operator: 'WEBHOOK',
          rawPayload: payload,
        });

        const bookingRef = payment.booking?.bookingReference || bookingReference || '';
        return NextResponse.redirect(
          `${config.APP_BASE_URL}/booking/status?ref=${encodeURIComponent(bookingRef)}&status=failed&reason=${encodeURIComponent(reason)}&tran_id=${encodeURIComponent(tran_id)}`,
          303
        );
      }
    }

    return NextResponse.redirect(
      `${config.APP_BASE_URL}/booking/status?status=failed&reason=${encodeURIComponent(reason)}`,
      303
    );
  } catch (err: any) {
    console.error('[SSLCommerz Fail Callback] Error:', err.message);
    return NextResponse.redirect(
      `${config.APP_BASE_URL}/booking/status?status=failed&reason=transaction_failed`,
      303
    );
  }
}
