import React, { Suspense } from 'react';
import ManageBookingClient from './ManageBookingClient';

export const metadata = {
  title: 'Manage Your Booking & Print E-Ticket | Horizon Voyages',
  description: 'Lookup your booking reference to check live status, download PDF e-tickets and vouchers, or request itinerary modification.',
};

export default function ManageBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ManageBookingClient />
    </Suspense>
  );
}
