import { NextResponse } from 'next/server';
import { TrainInventoryEngine } from '@/services/train/trainInventoryEngine';
import { TrainTicketSecurity } from '@/services/train/trainTicketSecurity';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';
import { encryptData, maskIdNumber } from '@/lib/crypto';
import { getTodayDateString } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard
    const { user, errorResponse } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const {
      holdSessionId,
      bookingRef,
      passengers = [],
      contactPhone,
      contactEmail,
    } = body;

    if (!holdSessionId || !passengers || !Array.isArray(passengers) || passengers.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Hold session ID and passenger details are required.' },
        { status: 400 }
      );
    }

    if (passengers.length > 4) {
      return NextResponse.json(
        { success: false, error: 'Bangladesh Railway limits bookings to a maximum of 4 passengers per transaction.' },
        { status: 400 }
      );
    }

    // 1. Require booking holder NID on lead passenger; co-travelers remain optional (max 4 tickets per single NID)
    const nidCounts = new Map<string, number>();
    const normalizedPassengers = passengers.map((p: any, idx: number) => ({
      ...p,
      name: (p.name || '').trim() || `Passenger ${idx + 1}`,
      nidNumber: (p.nidNumber || '').trim(),
    }));

    if (!normalizedPassengers[0]?.nidNumber) {
      return NextResponse.json(
        {
          success: false,
          error: 'Booking holder National ID / Birth Certificate number is required.',
        },
        { status: 400 }
      );
    }

    for (const p of normalizedPassengers) {
      if (!p.nidNumber) {
        // Co-traveler NIDs remain optional
        continue;
      }

      const validation = TrainTicketSecurity.validatePassengerId(p.nidNumber, p.documentType);
      if (!validation.isValid) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid ID for passenger "${p.name}": ${validation.errorMessage}`,
          },
          { status: 400 }
        );
      }

      // Check max 4 seats per single NID in this request
      const count = (nidCounts.get(validation.normalizedId) || 0) + 1;
      if (count > 4) {
        return NextResponse.json(
          {
            success: false,
            error: `National ID ${validation.normalizedId} cannot be used for more than 4 tickets per Bangladesh Railway quota.`,
          },
          { status: 400 }
        );
      }
      nidCounts.set(validation.normalizedId, count);
    }

    // 2. Fetch the held records to verify they belong to this session
    const heldRecords = await prisma.trainSeatOccupancy.findMany({
      where: {
        holdSessionId,
        status: 'HELD',
      },
    });

    if (heldRecords.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Hold session expired or already confirmed. Please search again and reserve your seats.',
        },
        { status: 410 }
      );
    }

    const trainNumber = heldRecords[0].trainNumber;
    const run = await prisma.trainRun.findUnique({ where: { id: heldRecords[0].runId } });
    const train = await prisma.trainService.findUnique({ where: { trainNumber } });

    // Generate reference if not supplied
    const finalBookingRef = bookingRef || `BR-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 3. Confirm seats in DB
    await TrainInventoryEngine.confirmBooking({
      holdSessionId,
      bookingRef: finalBookingRef,
      passengers: normalizedPassengers,
    });

    // 4. Generate digital QR e-tickets
    const primaryPassenger = normalizedPassengers[0];
    const seatNumbers = heldRecords.map((h) => `${h.coachCode}-${h.seatNumber}`);

    const digitalTicket = TrainTicketSecurity.generateDigitalTicketQR({
      bookingRef: finalBookingRef,
      trainNumber,
      trainName: train?.name || `Train ${trainNumber}`,
      journeyDate: run?.journeyDate || getTodayDateString(0),
      fromStationCode: train?.originStation || 'DA',
      toStationCode: train?.destStation || 'CA',
      coachCode: heldRecords[0].coachCode,
      seatNumbers,
      passengerName: primaryPassenger.name,
      passengerNid: primaryPassenger.nidNumber || 'OPTIONAL',
    });

    // 5. Ensure master Booking and Passenger snapshots exist in DB linked to user
    const existingBooking = await prisma.booking.findUnique({
      where: { bookingReference: finalBookingRef },
    });

    if (!existingBooking) {
      const newBooking = await prisma.booking.create({
        data: {
          bookingReference: finalBookingRef,
          bookingType: 'TRAIN',
          userId: user!.id,
          status: 'CONFIRMED',
          ticketingStatus: 'ISSUED',
          totalAmount: heldRecords.length * 750,
          totalAmountPaisa: heldRecords.length * 75000,
          currency: 'BDT',
          guestName: primaryPassenger.name || user!.name,
          guestEmail: contactEmail || user!.email || 'traveler@horizonvoyages.com',
          guestPhone: contactPhone || user!.phone || '+8801819123456',
          items: {
            create: [
              {
                itemType: 'TRAIN_SEAT',
                title: `${train?.name || `Train ${trainNumber}`} (${seatNumbers.join(', ')})`,
                description: `Bangladesh Railway Intercity ${trainNumber}`,
                detailsJson: JSON.stringify({
                  trainNumber,
                  trainName: train?.name,
                  seats: seatNumbers,
                  passengers: normalizedPassengers,
                }),
              },
            ],
          },
        },
      });

      for (let i = 0; i < normalizedPassengers.length; i++) {
        const p = normalizedPassengers[i];
        const plainId = p.nidNumber || '';
        await prisma.passenger.create({
          data: {
            bookingId: newBooking.id,
            sourceTravelerId: p.sourceTravelerId || null,
            title: p.title || 'MR',
            firstName: p.name.split(' ')[0] || 'Passenger',
            lastName: p.name.split(' ').slice(1).join(' ') || '',
            idType: p.documentType || 'NID',
            idNumberEncrypted: plainId ? encryptData(plainId) : null,
            idNumberMasked: plainId ? maskIdNumber(plainId) : null,
            seatNumber: seatNumbers[i] || null,
            ticketNumber: finalBookingRef,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      bookingRef: finalBookingRef,
      trainNumber,
      trainName: train?.name,
      journeyDate: run?.journeyDate,
      confirmedSeats: seatNumbers,
      passengersCount: passengers.length,
      contactPhone,
      contactEmail,
      digitalTicket,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
