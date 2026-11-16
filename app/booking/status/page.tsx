import React, { Suspense } from 'react';
import { BookingStatusClient } from './BookingStatusClient';
import { Loader2 } from 'lucide-react';

export const metadata = {
  title: 'Booking Payment Status | Horizon Voyages',
  description: 'Payment status verification and ticket confirmation for Horizon Voyages bookings.',
};

export default function BookingStatusPage() {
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
      <BookingStatusClient />
    </Suspense>
  );
}
