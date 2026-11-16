import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET(request: Request) {
  try {
    const config = getServerConfig();
    const { searchParams } = new URL(request.url);
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [todayBookings, allPayments, pendingTicketingCount, failedPaymentsCount] = await Promise.all([
      prisma.booking.findMany({
        where: { createdAt: { gte: todayStart } },
      }),
      prisma.payment.findMany({
        where: { createdAt: { gte: todayStart } },
      }),
      prisma.booking.count({
        where: { status: 'CONFIRMED', ticketingStatus: 'PENDING' },
      }),
      prisma.payment.count({
        where: { status: 'FAILED' },
      }),
    ]);

    const todayRevenue = allPayments
      .filter((p) => p.status === 'PAID' || p.status === 'COMPLETED')
      .reduce((sum, p) => sum + p.amount, 0);

    return NextResponse.json({
      success: true,
      stats: {
        todayBookingsCount: todayBookings.length,
        todayRevenueBdt: todayRevenue,
        pendingTicketingCount,
        failedPaymentsCount,
        supplierErrorRatePercent: 0.2, // normal baseline
        activeProviders: {
          flight: config.FLIGHT_PROVIDER,
          hotel: config.HOTEL_PROVIDER,
          payment: config.PAYMENT_GATEWAYS,
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
