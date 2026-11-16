import React, { Suspense } from 'react';
import BookingCheckoutClient from './BookingCheckoutClient';

export const metadata = {
  title: 'Secure Booking & Checkout | Horizon Voyages',
  description: 'Complete your flight, hotel, or package reservation with bKash, Nagad, Rocket, or Cards. 100% secure SSL checkout with instant confirmed e-ticket.',
};

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <BookingCheckoutClient />
    </Suspense>
  );
}
