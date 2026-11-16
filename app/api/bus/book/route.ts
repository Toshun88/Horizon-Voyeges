import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TransportBookingEngine } from '@/services/transport/bookingEngine';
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
      tripId,
      seatNumbers,
      travelers = [],
      contactEmail,
      contactPhone,
      guestName,
      boardingPoint,
      droppingPoint,
      totalPrice,
      paymentMethod = 'BKASH',
    } = body;

    if (!tripId || !seatNumbers || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return NextResponse.json({ success: false, message: 'Invalid booking payload' }, { status: 400 });
    }

    const bookingReference = `HV-BUS-${Math.floor(100000 + Math.random() * 900000)}`;
    const totalAmountPaisa = Math.round((totalPrice || 0) * 100);

    const booking = await prisma.$transaction(async (tx) => {
      // 1. Ensure trip exists in DB (even if originally on-demand)
      const trip = await TransportBookingEngine.ensureTripExists(tx, tripId);
      if (!trip) {
        throw new Error('Trip departure not found.');
      }
      const effectiveTripId = trip.id;

      // 2. Mark seats as BOOKED
      await tx.transportSeat.updateMany({
        where: {
          tripId: effectiveTripId,
          seatNumber: { in: seatNumbers },
        },
        data: {
          status: 'BOOKED',
          bookingId: bookingReference,
        },
      });

      // 3. Remove seat locks
      await tx.transportSeatLock.deleteMany({
        where: {
          tripId: effectiveTripId,
          seatNumber: { in: seatNumbers },
        },
      });

      // 4. Decrement availableSeats on trip
      await tx.transportTrip.update({
        where: { id: effectiveTripId },
        data: {
          availableSeats: { decrement: seatNumbers.length },
        },
      });

      // 5. Create master Booking record strictly linked to userId
      const newBooking = await tx.booking.create({
        data: {
          bookingReference,
          bookingType: 'BUS',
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
                itemType: 'BUS_SEAT',
                itemId: trip.id,
                title: `${trip.route.operator.name} (${trip.route.coachType}) - Seats: ${seatNumbers.join(', ')}`,
                description: `${trip.route.fromCity} to ${trip.route.toCity} on ${trip.journeyDate} at ${trip.departureTime}`,
                detailsJson: JSON.stringify({
                  operator: trip.route.operator.name,
                  tripNumber: trip.tripNumber,
                  fromCity: trip.route.fromCity,
                  toCity: trip.route.toCity,
                  journeyDate: trip.journeyDate,
                  departureTime: trip.departureTime,
                  boardingPoint: boardingPoint || trip.route.boardingPoint,
                  droppingPoint: droppingPoint || trip.route.droppingPoint,
                  seats: seatNumbers,
                  coachType: trip.route.coachType,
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

      // 6. Create Passenger snapshot records for each seat
      for (let i = 0; i < seatNumbers.length; i++) {
        const tr = travelers[i] || {};
        const plainId = tr.idNumber || tr.nidNumber || tr.passportNumber || '';
        await tx.passenger.create({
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
            seatNumber: seatNumbers[i],
            ticketNumber: bookingReference,
          },
        });
      }

      return newBooking;
    });

    return NextResponse.json({
      success: true,
      bookingReference: booking.bookingReference,
      bookingId: booking.id,
      seats: seatNumbers,
      message: 'Bus ticket reservation confirmed successfully.',
    });
  } catch (error: any) {
    console.error('Error creating bus booking:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
