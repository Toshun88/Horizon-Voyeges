import React, { Suspense } from 'react';
import BusResultsClient from './BusResultsClient';
import { BusService } from '@/services/bus/busService';
import { getTodayDateString } from '@/lib/utils';

export const metadata = {
  title: 'Bus Ticket Booking Bangladesh | Green Line, Shohagh, Hanif, Shyamoli | Horizon Voyages',
  description: 'Book AC & Sleeper bus tickets across Bangladesh with real-time seat map selection. Green Line, Shohagh, Hanif, Shyamoli NR, Saint Martin. 100% verified fares.',
};

export default async function BusPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const fromCity = params.from || params.fromCity || 'Dhaka';
  const toCity = params.to || params.toCity || "Cox's Bazar";
  const journeyDate = params.date || params.journeyDate || getTodayDateString(0);

  let initialTrips: any[] = [];
  try {
    initialTrips = await BusService.searchBuses({ fromCity, toCity, journeyDate });
  } catch (e) {
    console.error('Failed to prefetch bus trips on server:', e);
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-brand-navy">Loading verified bus departures...</p>
          </div>
        </div>
      }
    >
      <BusResultsClient initialTrips={initialTrips} />
    </Suspense>
  );
}
