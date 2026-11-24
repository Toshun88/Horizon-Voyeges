import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { SslCommerzPaymentAdapter } from '@/services/payments/sslcommerzAdapter';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { getServerConfig } from '@/lib/serverConfig';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';
import { notificationProvider } from '@/services';

export async function POST(req: NextRequest) {
  const config = getServerConfig();

  try {
    const contentType = req.headers.get('content-type') || '';
    let body: Record<string, string> = {};

    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      formData.forEach((value, key) => {
        body[key] = value.toString();
      });
    } else {
      const rawJson = await req.json().catch(() => ({}));
      body = Object.fromEntries(
        Object.entries(rawJson).map(([k, v]) => [k, String(v)])
      );
    }

    const { val_id, tran_id, verify_sign, verify_key } = body;
    const valId = val_id;

    if (!val_id || !tran_id) {
      return NextResponse.json(
        { success: false, error: 'Missing val_id or tran_id' },
        { status: 400 }
      );
    }

    // 1. Idempotency Guard via WebhookEvent Table
    const rawPayloadStr = JSON.stringify(body);
    const payloadHash = crypto.createHash('sha256').update(rawPayloadStr).digest('hex');

    const existingEvent = await prisma.webhookEvent.findUnique({
      where: {
        provider_payloadHash: {
          provider: 'SSLCOMMERZ',
          payloadHash,
        },
      },
    });

    if (existingEvent && existingEvent.status === 'PROCESSED') {
      return NextResponse.json({
        success: true,
        message: 'IPN event already processed (idempotent)',
      });
    }

    const webhookRecord =
      existingEvent ||
      (await prisma.webhookEvent.create({
        data: {
          provider: 'SSLCOMMERZ',
          eventId: val_id,
          payloadHash,
          payloadJson: rawPayloadStr,
          status: 'PENDING',
        },
      }));

    // 2. Cryptographic IPN Signature Verification
    let isSignatureValid = true;
    if (verify_sign && verify_key) {
      isSignatureValid = SslCommerzPaymentAdapter.verifyIpnHash(
        body,
        config.SSLCOMMERZ_STORE_PASSWORD || ''
      );
      if (!isSignatureValid) {
        console.warn('[SSLCommerz IPN] verify_sign hash check mismatch; validating via Server-to-Server API');
      }
    }

    // 3. Server-to-Server Validation
    const ssl = new SslCommerzPaymentAdapter();
    const verifyRes = await ssl.verifyPayment(val_id);

    if (!isSignatureValid && (!verifyRes.success || !verifyRes.data)) {
      console.error('[SSLCommerz IPN] Both signature and server validation failed');
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: 'FAILED', errorMessage: 'Invalid signature hash and server validation failed' },
      });
      return NextResponse.json({ success: false, error: 'Invalid IPN signature' }, { status: 403 });
    }

    const payment = await prisma.payment.findUnique({
      where: { transactionId: tran_id },
      include: { booking: true },
    });

    if (!payment) {
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: 'FAILED', errorMessage: `Payment not found for tran_id: ${tran_id}` },
      });
      return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
    }

    if (verifyRes.success && verifyRes.data) {
      const validatedAmountBDT = parseFloat(verifyRes.data.amount || '0');
      const validatedAmountPaisa = Math.round(validatedAmountBDT * 100);
      const expectedPaisa = payment.amountPaisa > 0 ? payment.amountPaisa : Math.round(payment.amount * 100);

      // Amount & Currency Verification
      if (validatedAmountPaisa !== expectedPaisa || verifyRes.data.currency !== 'BDT') {
        const mismatchError = `Amount mismatch in IPN: reported ${validatedAmountPaisa} paisa, expected ${expectedPaisa} paisa`;
        console.error(`[SSLCommerz IPN] ${mismatchError}`);

        await PaymentStateMachine.transition({
          paymentId: payment.id,
          targetStatus: 'FAILED',
          reason: mismatchError,
          operator: 'WEBHOOK',
          valId: val_id,
          rawPayload: body,
        });

        await prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { status: 'FAILED', errorMessage: mismatchError },
        });

        return NextResponse.json({ success: false, error: 'Amount mismatch' }, { status: 400 });
      }

      const storeAmountPaisa = verifyRes.data.store_amount
        ? Math.round(parseFloat(verifyRes.data.store_amount) * 100)
        : undefined;

      const transitionRes = await PaymentStateMachine.transition({
        paymentId: payment.id,
        targetStatus: 'PAID',
        reason: 'SSLCommerz IPN server-validated successfully',
        operator: 'WEBHOOK',
        gatewayRef: val_id,
        valId: val_id,
        bankTranId: verifyRes.data.bank_tran_id || body.bank_tran_id,
        cardType: verifyRes.data.card_type || body.card_type,
        cardBrand: verifyRes.data.card_brand || body.card_brand,
        cardIssuer: verifyRes.data.card_issuer || body.card_issuer,
        cardIssuerCountry: verifyRes.data.card_issuer_country || body.card_issuer_country,
        storeAmountPaisa,
        riskLevel: verifyRes.isRiskSuspicious ? 'HIGH_RISK_SUSPECT' : 'NORMAL',
        rawPayload: body,
      });

      if (transitionRes.success && !transitionRes.isIdempotent) {
        if (!verifyRes.isRiskSuspicious) {
          await DocumentGenerator.issueDocuments({ bookingId: payment.bookingId }).catch((e) => {
            console.error('[SSLCommerz IPN DocumentGenerator Error]:', e.message);
          });
        }

        await notificationProvider.sendBookingEmail({
          recipientEmail: payment.booking.guestEmail,
          recipientPhone: payment.booking.guestPhone,
          bookingReference: payment.booking.bookingReference,
          title: 'Payment Confirmed & E-Ticket Issued',
          summary: `Payment of ৳${payment.amount} confirmed via SSLCommerz IPN.`,
          amount: payment.amount,
        }).catch(() => {});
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
        reason: `SSLCommerz validation failed: ${verifyRes.status}`,
        operator: 'WEBHOOK',
        valId,
        rawPayload: body,
      });

      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: 'FAILED', errorMessage: `Validation status: ${verifyRes.status}` },
      });

      return NextResponse.json({ success: false, status: 'FAILED' });
    }
  } catch (err: any) {
    console.error('[SSLCommerz IPN Route Error]:', err.message);
    return NextResponse.json({ success: false, error: 'Internal error processing IPN' }, { status: 500 });
  }
}
