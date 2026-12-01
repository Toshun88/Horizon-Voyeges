import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get('ref') || '';
  const contact = searchParams.get('contact') || '';

  if (!ref) {
    return NextResponse.json({ success: false, message: 'Booking reference is required' }, { status: 400 });
  }

  try {
    const booking = await prisma.booking.findFirst({
      where: {
        bookingReference: {
          equals: ref.trim(),
        },
      },
      include: {
        items: true,
        payments: true,
        tickets: true,
        refunds: true,
        passengers: {
          select: {
            title: true,
            firstName: true,
            lastName: true,
            idNumberMasked: true,
            seatNumber: true,
            ticketNumber: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ success: false, message: 'No booking found matching reference: ' + ref }, { status: 404 });
    }

    return NextResponse.json({ success: true, booking });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
