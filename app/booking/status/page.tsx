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
          totalAmount: true,
          totalAmountPaisa: true,
          currency: true,
          status: true,
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { status: true },
          },
        },
      });

      if (booking) {
        initialBooking = {
          bookingReference: booking.bookingReference,
          totalAmount: booking.totalAmount,
          totalAmountPaisa: booking.totalAmountPaisa,
          currency: booking.currency,
          status: booking.status,
          paymentStatus: booking.payments[0]?.status || booking.status,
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
