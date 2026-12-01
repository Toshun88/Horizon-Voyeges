import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { generatePnr } from '@/lib/utils';
import { notificationProvider } from '@/services';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';
import { calculateGatewayFee, PaymentMethodType } from '@/services/payments/feeCalculator';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';
import { maskIdNumber, encryptData } from '@/lib/crypto';
import { markIntentConverted } from '@/lib/booking/bookingIntent';
import { getServerConfig } from '@/lib/serverConfig';
import { TrainInventoryEngine } from '@/services/train/trainInventoryEngine';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard (Non-negotiable)
    const { user, errorResponse, session } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const {
      bookingType = 'FLIGHT',
      item,
      travelers = [],
      contact = {},
      totalAmount,
      discountAmount = 0,
      taxAmount = 0,
      convenienceFee = 0,
      promoCodeApplied,
      paymentMethod = 'BKASH',
      transactionId,
      currency = 'BDT',
      saveTravelersToProfile = false,
      intentToken,
    } = body;

    const pnr = generatePnr();
    const holdMinutes = 30;
    const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);
    const finalTxId = transactionId || `TRX-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Precise Paisa Math
    const totalAmountPaisa = Math.round(totalAmount * 100);
    const taxPaisa = Math.round(taxAmount * 100);
    const discountPaisa = Math.round(discountAmount * 100);
    const gatewayFeePaisa = Math.round(convenienceFee * 100);

    const config = getServerConfig();
    const isMock = config.PAYMENT_PROVIDER === 'mock';
    const isGroupTour = Boolean(item?.isGroupTour);
    const effectivePaymentMethod = isGroupTour ? 'OFFICE' : paymentMethod;
    const isOffice = effectivePaymentMethod === 'OFFICE';
    const trainMode = (process.env.TRAIN_BOOKING_MODE || 'assisted').toLowerCase();

    // Determine initial statuses
    let bookingStatus = 'CONFIRMED';
    let paymentStatus = 'PAID';
    let ticketingStatus = 'ISSUED';

    if (isOffice) {
      bookingStatus = 'PENDING';
      paymentStatus = 'PENDING';
      ticketingStatus = 'PENDING_PAYMENT';
    } else if (!isMock) {
      // In SSLCommerz mode, online bookings must be validated before becoming PAID/CONFIRMED
      bookingStatus = 'PAYMENT_PENDING';
      paymentStatus = 'INITIATED';
      ticketingStatus = 'PENDING_PAYMENT';
    } else if (bookingType === 'TRAIN' && trainMode === 'assisted') {
      ticketingStatus = 'PENDING_OFFICIAL_ISSUANCE';
    }

    // Determine gateway name
    let gatewayName = isMock ? 'MOCK' : 'SSLCOMMERZ';
    if (isOffice) gatewayName = 'OFFICE';

    const maskedTravelers = Array.isArray(travelers)
      ? travelers.map((t: any) => ({
          ...t,
          passportNumber: t.passportNumber ? maskIdNumber(t.passportNumber) : undefined,
          nidNumber: t.nidNumber ? maskIdNumber(t.nidNumber) : undefined,
        }))
      : [];

    // 2. Create Booking in Prisma with strictly associated userId
    const newBooking = await prisma.booking.create({
      data: {
        bookingReference: pnr,
        bookingType,
        userId: user!.id,
        guestEmail: (contact.email || user!.email || 'traveler@horizonvoyages.com').toLowerCase(),
        guestPhone: contact.phone || user!.phone || '01819123456',
        guestName: contact.name || user!.name || `${travelers[0]?.firstName || 'Traveler'} ${travelers[0]?.lastName || ''}`.trim(),
        status: bookingStatus,
        holdExpiresAt,
        ticketingStatus,
        totalAmount,
        totalAmountPaisa,
        discountAmount,
        taxAmount,
        convenienceFee,
        gatewayFeePaisa,
        currency,
        promoCodeApplied: promoCodeApplied || null,
        items: {
          create: [
            {
              itemType: bookingType,
              title:
                item?.title ||
                item?.airlineName ||
                item?.hotel?.name ||
                item?.trip?.operator ||
                item?.operator ||
                item?.trainName ||
                item?.name ||
                'Travel Booking',
              description:
                item?.flightNumber ||
                item?.room?.name ||
                item?.coachType ||
                (item?.trainNumber ? `Train #${item.trainNumber}` : 'Horizon Booking Item'),
              detailsJson: JSON.stringify({ item, travelers: maskedTravelers }),
            },
          ],
        },
        payments: {
          create: [
            {
              method: effectivePaymentMethod,
              gatewayName,
              transactionId: finalTxId,
              amount: totalAmount,
              amountPaisa: totalAmountPaisa,
              gatewayFeePaisa,
              currency,
              status: paymentStatus,
              walletNumber: contact.phone || null,
              logs: {
                create: [
                  {
                    fromStatus: 'INITIATED',
                    toStatus: paymentStatus,
                    reason: isGroupTour
                      ? 'Group tour offline cash reservation confirmed'
                      : isOffice
                      ? 'Offline office payment reserved'
                      : 'Payment confirmed at checkout',
                    operator: 'USER',
                  },
                ],
              },
            },
          ],
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    // 3. Create Immutable Passenger Snapshot Records
    if (Array.isArray(travelers)) {
      for (const tr of travelers) {
        const plainId = tr.idNumber || tr.passportNumber || tr.nidNumber || '';
        const encryptedId = plainId ? encryptData(plainId) : null;
        const maskedId = plainId ? maskIdNumber(plainId) : null;

        await prisma.passenger.create({
          data: {
            bookingId: newBooking.id,
            bookingItemId: newBooking.items[0]?.id || null,
            sourceTravelerId: tr.sourceTravelerId || tr.id || null,
            title: tr.title || 'MR',
            firstName: tr.firstName || 'Traveler',
            lastName: tr.lastName || '',
            dateOfBirth: tr.dateOfBirth || null,
            gender: tr.gender || 'MALE',
            passengerType: tr.passengerType || 'ADULT',
            idType: tr.idType || (tr.passportNumber ? 'PASSPORT' : 'NID'),
            idNumberEncrypted: encryptedId,
            idNumberMasked: maskedId,
            passportIssueDate: tr.passportIssueDate || null,
            passportExpiryDate: tr.passportExpiry || tr.passportExpiryDate || null,
            issuingCountry: tr.issuingCountry || 'Bangladesh',
            phone: tr.phone || contact.phone || null,
            email: tr.email || contact.email || null,
            frequentFlyerAirline: tr.frequentFlyerAirline || null,
            frequentFlyerNumber: tr.frequentFlyerNumber || null,
            mealPreference: tr.mealPreference || null,
            seatPreference: tr.seatPreference || null,
            seatNumber: tr.seatNumber || null,
            ticketNumber: pnr,
          },
        });
      }
    }

    // 4. Optionally Save New Travelers to User Profile (if requested and limit < 30)
    if (saveTravelersToProfile && Array.isArray(travelers)) {
      try {
        const currentCount = await prisma.traveler.count({ where: { userId: user!.id } });
        if (currentCount < 30) {
          for (const tr of travelers) {
            if (!tr.sourceTravelerId && tr.firstName && tr.lastName) {
              const plainId = tr.idNumber || tr.passportNumber || tr.nidNumber || '';
              const idHash = plainId
                ? crypto.createHash('sha256').update(plainId).digest('hex')
                : null;

              // Avoid duplicates by hash
              const existing = idHash
                ? await prisma.traveler.findFirst({
                    where: { userId: user!.id, idNumberHash: idHash },
                  })
                : null;

              if (!existing) {
                await prisma.traveler.create({
                  data: {
                    userId: user!.id,
                    title: tr.title || 'MR',
                    firstName: tr.firstName,
                    lastName: tr.lastName,
                    fullNameOnId: `${tr.firstName} ${tr.lastName}`.trim(),
                    dateOfBirth: tr.dateOfBirth || '1995-01-01',
                    gender: tr.gender || 'MALE',
                    nationality: tr.nationality || 'Bangladeshi',
                    idType: tr.idType || (tr.passportNumber ? 'PASSPORT' : 'NID'),
                    idNumberEncrypted: plainId ? encryptData(plainId) : null,
                    idNumberMasked: plainId ? maskIdNumber(plainId) : null,
                    idNumberHash: idHash,
                    passportExpiry: tr.passportExpiry || null,
                    relationship: tr.relationship || 'OTHER',
                    frequentFlyerAirline: tr.frequentFlyerAirline || null,
                    frequentFlyerNumber: tr.frequentFlyerNumber || null,
                    email: tr.email || null,
                    phone: tr.phone || null,
                  },
                });
              }
            }
          }
        }
      } catch (e: any) {
        console.warn('[BookingAPI] Non-blocking traveler save note:', e.message);
      }
    }

    // 5. Train Ticket Specific Inventory & Concierge Processing
    if (bookingType === 'TRAIN') {
      try {
        if (item?.holdSessionId) {
          // Link held seats to the newly created booking reference
          await prisma.trainSeatOccupancy.updateMany({
            where: { holdSessionId: item.holdSessionId },
            data: { bookingId: pnr },
          });

          // If payment was settled immediately (e.g. MOCK or testing), confirm the hold
          if (paymentStatus === 'PAID') {
            await TrainInventoryEngine.confirmBooking({
              holdSessionId: item.holdSessionId,
              bookingRef: pnr,
              passengers: Array.isArray(travelers)
                ? travelers.map((t: any, idx: number) => ({
                    name: `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Traveler',
                    nidNumber: t.nidNumber || t.idNumber || 'VERIFIED_NID',
                    coachCode: item.seats?.[idx]?.split('-')?.[0] || item.coachCode || 'CHA',
                    seatNumber: item.seats?.[idx]?.split('-')?.[1] || item.seats?.[idx] || String(idx + 1),
                  }))
                : [],
            }).catch((err) => console.warn('[BookingAPI] Train hold confirmation note:', err.message));
          }
        }

        // If assisted concierge booking, record in trainAssistedRequest
        if (item?.isAssisted) {
          await prisma.trainAssistedRequest.create({
            data: {
              requestId: `TR-REQ-${pnr}`,
              trainNumber: item.trainNumber || 'BR-INTERCITY',
              trainName: item.trainName || 'Intercity Express',
              fromStation: item.fromStation || 'Dhaka',
              toStation: item.toStation || 'Chattogram',
              journeyDate: item.journeyDate || new Date().toISOString().split('T')[0],
              seatClass: item.seatClass || item.classCode || 'Snigdha',
              passengerCount: item.passengerCount || travelers.length || 1,
              passengerNames: JSON.stringify(travelers.map((t: any) => `${t.firstName || ''} ${t.lastName || ''}`.trim())),
              passengerNids: JSON.stringify(travelers.map((t: any) => t.nidNumber || t.idNumber || '')),
              contactPhone: contact.phone || user!.phone || '01819123456',
              contactEmail: contact.email || user!.email || 'traveler@horizonvoyages.com',
              serviceFeeBDT:
                item.serviceFeeBDT ??
                20 * (item.seats?.length || item.selectedSeats?.length || item.passengerCount || travelers.length || 1),
              ticketFareBDT: (item.fareBDT || 500) * (item.passengerCount || travelers.length || 1),
              totalAmountBDT: totalAmount,
              paymentStatus,
              bookingStatus: paymentStatus === 'PAID' ? 'CONFIRMED' : 'REQUESTED',
              sourceUrl: 'https://eticket.railway.gov.bd',
            },
          }).catch((err) => console.warn('[BookingAPI] Train assisted request note:', err.message));
        }
      } catch (trainErr: any) {
        console.warn('[BookingAPI] Train inventory sync note:', trainErr.message);
      }
    }

    // 6. Mark BookingIntent Converted
    if (intentToken) {
      await markIntentConverted(intentToken);
    }

    // 6. Generate Fiscal Invoice
    let invoice = null;
    try {
      invoice = await DocumentGenerator.generateInvoice(newBooking.id);
    } catch (e: any) {
      console.warn('[BookingAPI] Non-blocking invoice generation note:', e.message);
    }

    // 7. Generate Official Ticket / Voucher (Only once payment is confirmed)
    let issuedDocument = null;
    if (paymentStatus === 'PAID') {
      try {
        issuedDocument = await DocumentGenerator.issueDocuments({
          bookingId: newBooking.id,
          operator: 'SYSTEM',
        });
      } catch (e: any) {
        console.warn('[BookingAPI] Non-blocking ticket generation note:', e.message);
      }
    }

    // 8. Create Receipt for confirmed payment
    if (paymentStatus === 'PAID') {
      try {
        const paymentRecord = (newBooking as any).payments?.[0];
        const receiptSeq = Math.floor(10000 + Math.random() * 90000);
        await prisma.receipt.create({
          data: {
            receiptNumber: `REC-${new Date().getFullYear()}-${receiptSeq}`,
            bookingId: newBooking.id,
            paymentId: paymentRecord?.id,
            amountPaisa: totalAmountPaisa,
            paymentMethod,
            gatewayRef: finalTxId,
            issuedBy: 'SYSTEM',
          },
        });
      } catch (e: any) {
        console.warn('[BookingAPI] Non-blocking receipt generation note:', e.message);
      }
    }

    // 9. Dispatch notification to authenticated customer
    try {
      await notificationProvider.sendBookingEmail({
        recipientEmail: contact.email || user!.email || 'traveler@horizonvoyages.com',
        recipientPhone: contact.phone || user!.phone || '01819123456',
        bookingReference: pnr,
        title: `${bookingType} Booking ${bookingStatus === 'CONFIRMED' ? 'Confirmed' : 'Placed on Hold'}`,
        summary: `Booking for ${contact.name || user!.name} (${bookingType})`,
        amount: totalAmount,
      });
    } catch (e: any) {
      console.warn('[BookingAPI] Notification dispatch note:', e.message);
    }

    return NextResponse.json({
      success: true,
      booking: {
        ...newBooking,
        invoice,
        issuedDocument,
      },
    });
  } catch (error: any) {
    console.error('Booking persistence error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to save booking',
      },
      { status: 500 }
    );
  }
}
