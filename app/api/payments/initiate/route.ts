import { NextResponse } from 'next/server';
import { paymentProvider } from '@/services';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard
    const { user, errorResponse } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const {
      bookingReference = 'PENDING',
      bookingId,
      amount,
      currency = 'BDT',
      method = 'SSLCOMMERZ',
      channelCode,
      productType,
      customerPhone,
      customerEmail,
      cardDetails,
      emiSelected,
      emiTenureMonths,
    } = body;

    const config = getServerConfig();

    // 2. Fetch booking if reference/id provided to guarantee data integrity
    let matchedBooking = null;
    if (bookingId || (bookingReference && bookingReference !== 'PENDING')) {
      matchedBooking = await prisma.booking.findFirst({
        where: {
          OR: [
            ...(bookingId ? [{ id: bookingId }] : []),
            ...(bookingReference && bookingReference !== 'PENDING' ? [{ bookingReference }] : []),
          ],
        },
        include: {
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { attempts: true },
          },
        },
      });
    }

    const finalAmount = matchedBooking
      ? (matchedBooking.totalAmountPaisa > 0 ? matchedBooking.totalAmountPaisa / 100 : matchedBooking.totalAmount)
      : (amount || 0);

    const targetBookingRef = matchedBooking?.bookingReference || bookingReference;
    const existingPayment = matchedBooking?.payments?.[0];
    const attemptNumber = (existingPayment?.attempts?.length || 0) + 1;

    // 3. Initiate payment session via payment provider
    const result = await paymentProvider.initiatePayment({
      bookingReference: targetBookingRef,
      amount: finalAmount,
      currency,
      method,
      channelCode: channelCode || method?.toLowerCase(),
      customerPhone: customerPhone || user!.phone || matchedBooking?.guestPhone || undefined,
      customerEmail: customerEmail || user!.email || matchedBooking?.guestEmail || 'traveler@horizonvoyages.com',
      cardDetails,
      userId: user!.id,
      productType: productType || matchedBooking?.bookingType || 'TRAVEL',
      attemptNumber,
      paymentId: existingPayment?.id,
      emiSelected,
      emiTenureMonths,
    });

    // 4. If transaction was initiated and booking exists, persist the new tranId and attempt
    if (result.success && matchedBooking) {
      const tranId = result.transactionId;
      const amountPaisa = Math.round(finalAmount * 100);

      if (existingPayment) {
        // Update existing payment transactionId and session key
        await prisma.payment.update({
          where: { id: existingPayment.id },
          data: {
            transactionId: tranId,
            sessionKey: result.sessionKey || existingPayment.sessionKey,
            gatewayName: config.PAYMENT_PROVIDER === 'mock' ? 'MOCK' : 'SSLCOMMERZ',
            method: method.toUpperCase(),
            amountPaisa,
            status: config.PAYMENT_PROVIDER === 'mock' ? 'PAID' : 'INITIATED',
            attempts: {
              create: {
                attemptNumber,
                tranId,
                method: method.toUpperCase(),
                amountPaisa,
                status: 'INITIATED',
                gatewaySessionId: result.sessionKey || null,
              },
            },
          },
        });
      } else {
        // Create initial Payment record
        await prisma.payment.create({
          data: {
            bookingId: matchedBooking.id,
            userId: user!.id,
            method: method.toUpperCase(),
            gatewayName: config.PAYMENT_PROVIDER === 'mock' ? 'MOCK' : 'SSLCOMMERZ',
            transactionId: tranId,
            sessionKey: result.sessionKey || null,
            amount: finalAmount,
            amountPaisa,
            currency,
            status: config.PAYMENT_PROVIDER === 'mock' ? 'PAID' : 'INITIATED',
            attempts: {
              create: {
                attemptNumber,
                tranId,
                method: method.toUpperCase(),
                amountPaisa,
                status: 'INITIATED',
                gatewaySessionId: result.sessionKey || null,
              },
            },
            logs: {
              create: {
                fromStatus: 'INITIATED',
                toStatus: config.PAYMENT_PROVIDER === 'mock' ? 'PAID' : 'INITIATED',
                reason: `Payment initiated via ${method} (attempt ${attemptNumber})`,
                operator: 'USER',
              },
            },
          },
        });
      }
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Payment initiation error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || 'Payment processing failed',
      },
      { status: 500 }
    );
  }
}
