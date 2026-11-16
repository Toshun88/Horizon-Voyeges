import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getServerConfig();
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    // Fetch payments with bookings
    const payments = await prisma.payment.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        booking: true,
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    // Detect reconciliation mismatches
    const items = payments.map((p) => {
      const hasAmountMismatch = p.amount !== p.booking.totalAmount;
      const isSuspicious = p.riskLevel.includes('HIGH') || hasAmountMismatch;
      const statusConflict =
        (p.status === 'PAID' && p.booking.status !== 'CONFIRMED') ||
        (p.status === 'FAILED' && p.booking.status === 'CONFIRMED');

      return {
        id: p.id,
        transactionId: p.transactionId,
        gatewayRef: p.gatewayRef,
        gatewayName: p.gatewayName,
        method: p.method,
        amount: p.amount,
        bookingTotal: p.booking.totalAmount,
        currency: p.currency,
        status: p.status,
        bookingStatus: p.booking.status,
        bookingReference: p.booking.bookingReference,
        riskLevel: p.riskLevel,
        hasMismatch: hasAmountMismatch || statusConflict,
        mismatchReason: hasAmountMismatch
          ? `Amount mismatch: Payment (${p.amount}) vs Booking (${p.booking.totalAmount})`
          : statusConflict
          ? `Status conflict: Payment is ${p.status} while Booking is ${p.booking.status}`
          : null,
        createdAt: p.createdAt,
        logs: p.logs,
      };
    });

    const totalMismatches = items.filter((i) => i.hasMismatch).length;

    return NextResponse.json({
      success: true,
      totalPayments: payments.length,
      totalMismatches,
      items,
    });
  } catch (error: any) {
    console.error('Reconciliation error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
