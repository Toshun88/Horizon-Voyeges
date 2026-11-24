import React, { Suspense } from 'react';
import HotelsResultsClient from './HotelsResultsClient';
import { hotelProvider } from '@/services';
import type { HotelResult } from '@/services/interfaces';
import { getTodayDateString } from '@/lib/utils';

export const metadata = {
  title: 'Hotel & Resort Booking Bangladesh | Cox\'s Bazar, Sylhet, Sajek | Horizon Voyages',
  description: 'Book luxury resorts and top-rated hotels in Cox\'s Bazar, Sreemangal, Saint Martin, Sajek Valley and Dhaka. Guaranteed lowest prices, breakfast included, pay with bKash.',
};

export default async function HotelsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const destination = params.destination || "Cox's Bazar";
  const checkIn = params.checkIn || getTodayDateString(0);
  const checkOut = params.checkOut || getTodayDateString(2);
  const guests = parseInt(params.guests || '2', 10);
  const rooms = parseInt(params.rooms || '1', 10);

  let initialHotels: HotelResult[] = [];
  try {
    initialHotels = await hotelProvider.searchHotels({
      destination,
      checkIn,
      checkOut,
      guests,
      rooms,
    });
  } catch (e) {
    console.error('Failed to prefetch hotels on server:', e);
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-brand-navy">Searching hotels & resorts...</p>
          </div>
        </div>
      }
    >
      <HotelsResultsClient initialHotels={initialHotels} />
    </Suspense>
  );
}
