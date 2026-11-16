import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { vertical, serviceTitle, travelDate } = body;

    if (!vertical) {
      return NextResponse.json({ success: false, error: 'Travel vertical is required' }, { status: 400 });
    }

    const where: any = {
      bookingType: vertical.toUpperCase(),
      status: { in: ['CONFIRMED', 'PAID', 'TICKETED', 'TICKET_PENDING'] },
    };

    if (serviceTitle && serviceTitle.trim()) {
      where.items = {
        some: {
          title: { contains: serviceTitle.trim() },
        },
      };
    }

    const affectedBookings = await prisma.booking.findMany({
      where,
      take: 100,
      include: {
        items: true,
        user: true,
      },
    });

    return NextResponse.json({
      success: true,
      count: affectedBookings.length,
      bookings: affectedBookings.map((b) => ({
        id: b.id,
        bookingReference: b.bookingReference,
        guestName: b.guestName,
        guestPhone: b.guestPhone,
        guestEmail: b.guestEmail,
        totalAmount: b.totalAmount,
        title: b.items?.[0]?.title || `${b.bookingType} Trip`,
        status: b.status,
      })),
    });
  } catch (error: any) {
    console.error('Error identifying affected bookings:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
