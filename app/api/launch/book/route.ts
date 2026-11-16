import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';
import { encryptData, maskIdNumber } from '@/lib/crypto';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard
    const { user, errorResponse } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const {
      voyageId,
      cabinClass,
      cabinCount = 1,
      travelers = [],
      contactEmail,
      contactPhone,
      guestName,
      totalPrice,
      paymentMethod = 'BKASH',
    } = body;

    const bookingReference = `HV-LNC-${Math.floor(100000 + Math.random() * 900000)}`;
    const totalAmountPaisa = Math.round((totalPrice || 0) * 100);

    const newBooking = await prisma.booking.create({
      data: {
        bookingReference,
        bookingType: 'LAUNCH',
        userId: user!.id,
        status: 'CONFIRMED',
        ticketingStatus: 'ISSUED',
        totalAmount: totalPrice,
        totalAmountPaisa,
        currency: 'BDT',
        guestName: guestName || contactEmail || user!.name,
        guestEmail: contactEmail || user!.email || 'traveler@horizonvoyages.com',
        guestPhone: contactPhone || user!.phone || '+8801819123456',
        items: {
          create: [
            {
              itemType: 'LAUNCH_CABIN',
              itemId: voyageId || 'voyage-1',
              title: `${cabinClass || 'Double Deluxe VIP AC Cabin'} (x${cabinCount})`,
              description: `River vessel cabin journey departing Sadarghat River Port, Dhaka`,
              detailsJson: JSON.stringify({
                voyageId,
                cabinClass,
                cabinCount,
                travelers,
                boardingTerminal: 'Sadarghat River Port, Dhaka',
                issuedAt: new Date().toISOString(),
              }),
            },
          ],
        },
        payments: {
          create: [
            {
              method: paymentMethod || 'BKASH',
              transactionId: `TXN-${bookingReference}`,
              gatewayName: paymentMethod || 'BKASH',
              amount: totalPrice,
              amountPaisa: totalAmountPaisa,
              currency: 'BDT',
              status: 'PAID',
            },
          ],
        },
      },
      include: {
        items: true,
      },
    });

    // Create Passenger snapshot records for cabin travelers
    if (Array.isArray(travelers) && travelers.length > 0) {
      for (const tr of travelers) {
        const plainId = tr.idNumber || tr.nidNumber || tr.passportNumber || '';
        await prisma.passenger.create({
          data: {
            bookingId: newBooking.id,
            bookingItemId: newBooking.items[0]?.id || null,
            sourceTravelerId: tr.sourceTravelerId || tr.id || null,
            title: tr.title || 'MR',
            firstName: tr.firstName || user!.name.split(' ')[0] || 'Passenger',
            lastName: tr.lastName || user!.name.split(' ').slice(1).join(' ') || '',
            gender: tr.gender || 'MALE',
            idType: tr.idType || 'NID',
            idNumberEncrypted: plainId ? encryptData(plainId) : null,
            idNumberMasked: plainId ? maskIdNumber(plainId) : null,
            ticketNumber: bookingReference,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      bookingReference: newBooking.bookingReference,
      bookingId: newBooking.id,
      cabinClass,
      cabinCount,
      message: 'Launch cabin reservation confirmed successfully.',
    });
  } catch (error: any) {
    console.error('Error creating launch booking:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
