import React, { Suspense } from 'react';
import { BookingStatusClient, InitialBookingStatusData } from './BookingStatusClient';
import { Loader2 } from 'lucide-react';
import prisma from '@/lib/prisma';

export const metadata = {
  title: 'Booking Payment Status | Horizon Voyages',
  description: 'Payment status verification and ticket confirmation for Horizon Voyages bookings.',
};

export const dynamic = 'force-dynamic';

export default async function BookingStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; pnr?: string; tran_id?: string; status?: string }>;
}) {
  const params = await searchParams;
  const ref = (params.ref || params.pnr || '').trim();
  const tranId = (params.tran_id || '').trim();

  let initialBooking: InitialBookingStatusData | null = null;

  if (ref || tranId) {
    try {
      const booking = await prisma.booking.findFirst({
        where: {
          OR: [
            ...(ref ? [{ bookingReference: ref.toUpperCase() }] : []),
            ...(tranId ? [{ payments: { some: { transactionId: tranId } } }] : []),
          ],
        },
        select: {
          bookingReference: true,
          bookingType: true,
          guestName: true,
          guestEmail: true,
          guestPhone: true,
          ticketingStatus: true,
          totalAmount: true,
          totalAmountPaisa: true,
          taxAmount: true,
          convenienceFee: true,
          discountAmount: true,
          currency: true,
          status: true,
          createdAt: true,
          items: {
            select: {
              itemType: true,
              title: true,
              description: true,
              detailsJson: true,
            },
          },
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
          tickets: {
            select: {
              ticketNumber: true,
              productType: true,
              issuerName: true,
              productTitle: true,
              status: true,
              documents: {
                where: { isCurrent: true },
                take: 1,
                select: {
                  verificationCode: true,
                  documentType: true,
                  issuerStatement: true,
                },
              },
            },
          },
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              status: true,
              method: true,
              gatewayName: true,
              transactionId: true,
            },
          },
        },
      });

      if (booking) {
        initialBooking = {
          bookingReference: booking.bookingReference,
          bookingType: booking.bookingType,
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          guestPhone: booking.guestPhone,
          ticketingStatus: booking.ticketingStatus,
          totalAmount: booking.totalAmount,
          totalAmountPaisa: booking.totalAmountPaisa,
          taxAmount: booking.taxAmount,
          convenienceFee: booking.convenienceFee,
          discountAmount: booking.discountAmount,
          currency: booking.currency,
          status: booking.status,
          paymentStatus: booking.payments[0]?.status || booking.status,
          createdAt: booking.createdAt.toISOString(),
          items: booking.items,
          passengers: booking.passengers,
          tickets: booking.tickets,
          payments: booking.payments,
        };
      }
    } catch {
      initialBooking = null;
    }
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
          <h2 className="text-xl font-bold text-slate-800">Verifying Payment Status...</h2>
          <p className="text-sm text-slate-500 mt-1">Please do not refresh or close this window.</p>
        </div>
      }
    >
      <BookingStatusClient initialBooking={initialBooking} />
    </Suspense>
  );
}
