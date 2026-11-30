import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { SslCommerzPaymentAdapter } from '@/services/payments/sslcommerzAdapter';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { getServerConfig } from '@/lib/serverConfig';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';
import { notificationProvider } from '@/services';

async function processSuccessCallback(payload: Record<string, string>, baseUrl: string) {
  const config = getServerConfig();

  try {
    const {
      val_id,
      tran_id,
      card_type,
      card_brand,
      card_issuer,
      card_issuer_country,
      bank_tran_id,
      verify_sign,
      verify_key,
      value_a: bookingReference,
      value_b: paymentIdFromGateway,
    } = payload;
    const valId = val_id;

    // 1. Locate payment and booking in database early to guarantee activeRef for all redirects
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          ...(tran_id ? [{ transactionId: tran_id }] : []),
          ...(paymentIdFromGateway ? [{ id: paymentIdFromGateway }] : []),
          ...(bookingReference ? [{ booking: { bookingReference } }] : []),
        ],
      },
      include: { booking: true },
    });

    const activeRef = payment?.booking?.bookingReference || bookingReference || 'HV-PENDING';

    if (!val_id || !tran_id) {
      console.error('[SSLCommerz Success Callback] Missing val_id or tran_id');
      return NextResponse.redirect(
        `${baseUrl}/booking/status?ref=${encodeURIComponent(activeRef)}&status=failed&reason=missing_reference`,
        303
      );
    }

    if (!payment) {
      console.error(`[SSLCommerz Success Callback] Payment not found for tran_id: ${tran_id}`);
      return NextResponse.redirect(
        `${baseUrl}/booking/status?ref=${encodeURIComponent(activeRef)}&status=failed&reason=payment_not_found`,
        303
      );
    }

    // 2. IPN Hash verification if signature keys are present
    let isSignatureValid = true;
    if (verify_sign && verify_key) {
      isSignatureValid = SslCommerzPaymentAdapter.verifyIpnHash(
        payload,
        config.SSLCOMMERZ_STORE_PASSWORD || ''
      );
      if (!isSignatureValid) {
        console.warn(
          '[SSLCommerz Success Callback] verify_sign hash check mismatch; verifying via authoritative Server-to-Server Order Validation API'
        );
      }
    }

    // 3. Authoritative Server-to-Server Validation with SSLCommerz API
    const ssl = new SslCommerzPaymentAdapter();
    const verifyRes = await ssl.verifyPayment(val_id);

    if (!verifyRes.success || !verifyRes.data) {
      console.error(`[SSLCommerz Success Callback] Validation API rejected payment: ${verifyRes.status}`);
      await PaymentStateMachine.transition({
        paymentId: payment.id,
        targetStatus: 'FAILED',
        reason: isSignatureValid
          ? `Server validation failed: ${verifyRes.status}`
          : `Signature and Server validation failed: ${verifyRes.status}`,
        operator: 'WEBHOOK',
        valId,
        rawPayload: payload,
      });

      return NextResponse.redirect(
        `${baseUrl}/booking/status?ref=${encodeURIComponent(activeRef)}&status=failed&reason=${encodeURIComponent(
          isSignatureValid ? verifyRes.status : 'security_signature_invalid'
        )}`,
        303
      );
    }

    const validatedAmountBDT = parseFloat(verifyRes.data.amount || '0');
    const validatedAmountPaisa = Math.round(validatedAmountBDT * 100);
    const expectedPaisa = payment.amountPaisa > 0 ? payment.amountPaisa : Math.round(payment.amount * 100);
    const storeAmountPaisa = verifyRes.data.store_amount
      ? Math.round(parseFloat(verifyRes.data.store_amount) * 100)
      : undefined;

    // 4. Strict Financial Verification: Amount and Currency must match exactly
    if (validatedAmountPaisa !== expectedPaisa || verifyRes.data.currency !== 'BDT') {
      const mismatchReason = `Amount mismatch: Gateway reported BDT ${validatedAmountBDT} (${validatedAmountPaisa} paisa), expected ${expectedPaisa} paisa`;
      console.error(`[SSLCommerz Success Callback] CRITICAL: ${mismatchReason}`);

      await PaymentStateMachine.transition({
        paymentId: payment.id,
        targetStatus: 'FAILED',
        reason: mismatchReason,
        operator: 'WEBHOOK',
        valId,
        rawPayload: payload,
      });

      return NextResponse.redirect(
        `${baseUrl}/booking/status?ref=${payment.booking.bookingReference}&status=failed&reason=amount_mismatch`,
        303
      );
    }

    // 5. Risk Assessment Check
    const isRisk = verifyRes.isRiskSuspicious;
    const riskLevel = isRisk ? 'HIGH_RISK_SUSPECT' : 'NORMAL';

    // 6. Transition state machine to PAID
    const transitionRes = await PaymentStateMachine.transition({
      paymentId: payment.id,
      targetStatus: 'PAID',
      reason: `SSLCommerz validation verified successfully via ${verifyRes.data.card_type || 'CARD'}`,
      operator: 'WEBHOOK',
      gatewayRef: val_id,
      valId,
      bankTranId: verifyRes.data.bank_tran_id || bank_tran_id,
      cardType: verifyRes.data.card_type || card_type,
      cardBrand: verifyRes.data.card_brand || card_brand,
      cardIssuer: verifyRes.data.card_issuer || card_issuer,
      cardIssuerCountry: verifyRes.data.card_issuer_country || card_issuer_country,
      storeAmountPaisa,
      riskLevel,
      rawPayload: payload,
    });

    if (transitionRes.success && !transitionRes.isIdempotent) {
      // 7. Generate Ticket / Voucher / Receipt documents
      if (!isRisk) {
        await DocumentGenerator.issueDocuments({ bookingId: payment.bookingId }).catch((docErr) => {
          console.error('[DocumentGenerator Error]:', docErr.message);
        });
      }

      // 8. Dispatch Notifications
      await notificationProvider.sendBookingEmail({
        recipientEmail: payment.booking.guestEmail,
        recipientPhone: payment.booking.guestPhone,
        bookingReference: payment.booking.bookingReference,
        title: 'Payment Successful & Booking Confirmed',
        summary: `Your payment of ৳${payment.amount} has been verified via SSLCommerz.`,
        amount: payment.amount,
      }).catch(() => {});
    }

    // 9. Clean redirect (HTTP 303) so browser refresh NEVER re-submits POST
    const targetUrl = `${baseUrl}/booking/status?ref=${encodeURIComponent(payment.booking.bookingReference)}&status=success&tran_id=${encodeURIComponent(tran_id)}`;
    return NextResponse.redirect(targetUrl, 303);
  } catch (err: any) {
    console.error('[SSLCommerz Success Callback] Internal error:', err);
    return NextResponse.redirect(
      `${baseUrl}/booking/status?status=failed&reason=internal_error`,
      303
    );
  }
}

function resolveCallbackBaseUrl(req: NextRequest, fallbackBaseUrl: string): string {
  const host = req.nextUrl.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return req.nextUrl.origin;
  }
  return fallbackBaseUrl;
}

export async function POST(req: NextRequest) {
  const config = getServerConfig();
  const baseUrl = resolveCallbackBaseUrl(req, config.APP_BASE_URL);
  try {
    const formData = await req.formData();
    const payload: Record<string, string> = {};
    formData.forEach((value, key) => {
      payload[key] = value.toString();
    });
    return await processSuccessCallback(payload, baseUrl);
  } catch (err: any) {
    console.error('[SSLCommerz Success Callback] Failed to parse POST formData:', err);
    return NextResponse.redirect(
      `${baseUrl}/booking/status?status=failed&reason=invalid_callback`,
      303
    );
  }
}

export async function GET(req: NextRequest) {
  const config = getServerConfig();
  const baseUrl = resolveCallbackBaseUrl(req, config.APP_BASE_URL);
  const payload: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((value, key) => {
    payload[key] = value;
  });

  // If gateway sent validation params via GET, run full server validation
  if (payload.val_id && payload.tran_id) {
    return await processSuccessCallback(payload, baseUrl);
  }

  // If browser refreshed or navigated back directly without gateway params, redirect gracefully
  const ref = payload.ref || payload.value_a || '';
  const tranId = payload.tran_id || '';
  if (ref || tranId) {
    return NextResponse.redirect(
      `${baseUrl}/booking/status?ref=${encodeURIComponent(ref)}&tran_id=${encodeURIComponent(tranId)}&status=pending`,
      303
    );
  }

  return NextResponse.redirect(`${baseUrl}/account`, 303);
}
