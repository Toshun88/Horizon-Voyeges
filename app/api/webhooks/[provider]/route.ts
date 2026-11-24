import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { SslCommerzPaymentAdapter } from '@/services/payments/sslcommerzAdapter';
import { BkashPaymentAdapter } from '@/services/payments/bkashAdapter';
import { NagadPaymentAdapter } from '@/services/payments/nagadAdapter';
import { getServerConfig } from '@/lib/serverConfig';
import { notificationProvider } from '@/services';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const config = getServerConfig();

  try {
    const contentType = req.headers.get('content-type') || '';
    let body: any = {};

    if (contentType.includes('application/json')) {
      body = await req.json();
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await req.formData();
      body = Object.fromEntries(formData.entries());
    }

    // 1. Idempotency Guard via WebhookEvent & SHA-256 Hash
    const rawPayloadStr = JSON.stringify(body);
    const payloadHash = crypto.createHash('sha256').update(rawPayloadStr).digest('hex');

    const existingEvent = await prisma.webhookEvent.findUnique({
      where: {
        provider_payloadHash: {
          provider: provider.toUpperCase(),
          payloadHash,
        },
      },
    });

    if (existingEvent && existingEvent.status === 'PROCESSED') {
      console.log(`[Webhook] Duplicate webhook event ignored for ${provider} (hash: ${payloadHash})`);
      return NextResponse.json({ success: true, message: 'Already processed (idempotent)' });
    }

    const webhookRecord = existingEvent || (await prisma.webhookEvent.create({
      data: {
        provider: provider.toUpperCase(),
        eventId: body.val_id || body.paymentID || body.payment_ref_id || null,
        payloadHash,
        payloadJson: rawPayloadStr,
        status: 'PENDING',
      },
    }));

    console.log(`[Webhook] Processing POST from ${provider}`, {
      keys: Object.keys(body),
    });

    // 2. SSLCOMMERZ IPN or Redirect Callback
    if (provider.toLowerCase() === 'sslcommerz') {
      const { val_id, tran_id } = body;

      if (!val_id || !tran_id) {
        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'FAILED', errorMessage: 'Missing val_id or tran_id' },
        });
        return NextResponse.json({ error: 'Missing val_id or tran_id' }, { status: 400 });
      }

      // Verify IPN Hash if signature present
      let isValidSignature = true;
      if (body.verify_sign && body.verify_key) {
        isValidSignature = SslCommerzPaymentAdapter.verifyIpnHash(
          body,
          config.SSLCOMMERZ_STORE_PASSWORD || ''
        );
        if (!isValidSignature) {
          console.warn('[SSLCommerz Webhook] IPN signature hash mismatch; falling back to Server Validation API');
        }
      }

      // Server-to-server verification
      const ssl = new SslCommerzPaymentAdapter();
      const verifyRes = await ssl.verifyPayment(val_id);

      if (!isValidSignature && (!verifyRes.success || !verifyRes.data)) {
        console.error('[SSLCommerz Webhook] Invalid signature and server validation failed');
        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'FAILED', errorMessage: 'Invalid signature hash and server validation failed' },
        });
        return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
      }

      const payment = await prisma.payment.findUnique({
        where: { transactionId: tran_id },
        include: { booking: true },
      });

      if (!payment) {
        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'FAILED', errorMessage: 'Payment record not found' },
        });
        return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
      }

      if (verifyRes.success) {
        const validatedAmountPaisa = Math.round(parseFloat(verifyRes.data?.amount || '0') * 100);
        const expectedPaisa = payment.amountPaisa > 0 ? payment.amountPaisa : Math.round(payment.amount * 100);

        if (validatedAmountPaisa !== expectedPaisa) {
          await PaymentStateMachine.transition({
            paymentId: payment.id,
            targetStatus: 'FAILED',
            reason: `Amount mismatch: Gateway reported ${validatedAmountPaisa} paisa, expected ${expectedPaisa} paisa`,
            operator: 'WEBHOOK',
            rawPayload: body,
          });
          await prisma.webhookEvent.update({
            where: { id: webhookRecord.id },
            data: { status: 'FAILED', errorMessage: 'Amount mismatch' },
          });
          return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
        }

        const transitionRes = await PaymentStateMachine.transition({
          paymentId: payment.id,
          targetStatus: 'PAID',
          reason: 'SSLCommerz IPN verified successfully',
          operator: 'WEBHOOK',
          gatewayRef: val_id,
          rawPayload: body,
        });

        if (transitionRes.success && !transitionRes.isIdempotent) {
          // Generate ticket documents
          await DocumentGenerator.issueDocuments({ bookingId: payment.bookingId });

          // Send confirmation email
          await notificationProvider.sendBookingEmail({
            recipientEmail: payment.booking.guestEmail,
            recipientPhone: payment.booking.guestPhone,
            bookingReference: payment.booking.bookingReference,
            title: 'Payment Confirmed & Booking Ticket Issued',
            summary: `Payment of ৳${payment.amount} verified via SSLCommerz`,
            amount: payment.amount,
          });
        }

        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'PROCESSED', processedAt: new Date() },
        });

        return NextResponse.json({ success: true, status: 'PAID' });
      } else {
        await PaymentStateMachine.transition({
          paymentId: payment.id,
          targetStatus: 'FAILED',
          reason: `Gateway validation failed with status ${verifyRes.status}`,
          operator: 'WEBHOOK',
          rawPayload: body,
        });
        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'FAILED', errorMessage: `Gateway validation failed: ${verifyRes.status}` },
        });
        return NextResponse.json({ success: false, status: 'FAILED' });
      }
    }

    // 3. bKash Callback Webhook
    if (provider.toLowerCase() === 'bkash') {
      const { paymentID, status } = body;
      if (!paymentID) {
        return NextResponse.json({ error: 'Missing paymentID' }, { status: 400 });
      }

      const payment = await prisma.payment.findUnique({
        where: { transactionId: paymentID },
        include: { booking: true },
      });

      if (!payment) {
        return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
      }

      if (status === 'success') {
        const bkash = new BkashPaymentAdapter();
        const execRes = await bkash.executePayment(paymentID);

        if (execRes.success) {
          const transitionRes = await PaymentStateMachine.transition({
            paymentId: payment.id,
            targetStatus: 'PAID',
            reason: 'bKash executed payment verified',
            operator: 'WEBHOOK',
            gatewayRef: execRes.trxID,
            rawPayload: execRes.data,
          });

          if (transitionRes.success && !transitionRes.isIdempotent) {
            await DocumentGenerator.issueDocuments({ bookingId: payment.bookingId });

            await notificationProvider.sendBookingEmail({
              recipientEmail: payment.booking.guestEmail,
              recipientPhone: payment.booking.guestPhone,
              bookingReference: payment.booking.bookingReference,
              title: 'bKash Payment Verified & Ticket Issued',
              summary: `bKash TrxID: ${execRes.trxID}`,
              amount: payment.amount,
            });
          }

          await prisma.webhookEvent.update({
            where: { id: webhookRecord.id },
            data: { status: 'PROCESSED', processedAt: new Date() },
          });

          return NextResponse.json({ success: true, status: 'PAID' });
        }
      }

      await PaymentStateMachine.transition({
        paymentId: payment.id,
        targetStatus: 'FAILED',
        reason: `bKash payment failed with status: ${status}`,
        operator: 'WEBHOOK',
        rawPayload: body,
      });

      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: 'FAILED', errorMessage: `bKash status: ${status}` },
      });

      return NextResponse.json({ success: false, status: 'FAILED' });
    }

    // 4. Nagad Callback Webhook
    if (provider.toLowerCase() === 'nagad') {
      const { payment_ref_id } = body;
      const payment = await prisma.payment.findFirst({
        where: { transactionId: payment_ref_id },
        include: { booking: true },
      });

      if (!payment) {
        return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
      }

      const nagad = new NagadPaymentAdapter();
      const verifyRes = await nagad.verifyPayment(payment_ref_id);

      if (verifyRes.success) {
        await PaymentStateMachine.transition({
          paymentId: payment.id,
          targetStatus: 'PAID',
          reason: 'Nagad payment verified',
          operator: 'WEBHOOK',
          gatewayRef: payment_ref_id,
          rawPayload: verifyRes.data,
        });

        await DocumentGenerator.issueDocuments({ bookingId: payment.bookingId });

        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'PROCESSED', processedAt: new Date() },
        });

        return NextResponse.json({ success: true, status: 'PAID' });
      } else {
        await PaymentStateMachine.transition({
          paymentId: payment.id,
          targetStatus: 'FAILED',
          reason: 'Nagad payment verification failed',
          operator: 'WEBHOOK',
          rawPayload: body,
        });

        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'FAILED', errorMessage: 'Nagad verification failed' },
        });

        return NextResponse.json({ success: false, status: 'FAILED' });
      }
    }

    return NextResponse.json({ error: 'Unsupported provider' }, { status: 400 });
  } catch (err: any) {
    console.error(`[Webhook ${provider}] Processing error:`, err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Support GET callbacks for browser redirect flows
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await params;
    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const tranId = url.searchParams.get('tran_id') || url.searchParams.get('paymentID');

    console.log(`[Webhook GET Callback] ${provider} status: ${status}, tranId: ${tranId}`);

    if (tranId) {
      const payment = await prisma.payment.findUnique({
        where: { transactionId: tranId },
        include: { booking: true },
      });

      if (payment?.booking?.bookingReference) {
        return NextResponse.redirect(
          new URL(`/manage-booking?pnr=${payment.booking.bookingReference}&status=${status || 'completed'}`, req.url)
        );
      }
    }

    return NextResponse.redirect(new URL(`/manage-booking?status=${status || 'done'}`, req.url));
  } catch (error) {
    console.error('[Webhook GET Callback Error]', error);
    return NextResponse.redirect(new URL('/manage-booking?status=error', req.url));
  }
}
