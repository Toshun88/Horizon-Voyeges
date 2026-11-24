import React, { Suspense } from 'react';
import BusLaunchResultsClient from './BusLaunchResultsClient';
import { busProvider, launchProvider } from '@/services';
import type { BusLaunchTrip } from '@/services/interfaces';
import { getTodayDateString } from '@/lib/utils';

export const metadata = {
  title: 'Bus & Launch Ticket Booking Bangladesh | Green Line, Shohagh, Manami | Horizon Voyages',
  description: 'Book AC bus and launch cabin tickets across Bangladesh with real-time seat map selection. Green Line, Shohagh, Hanif, MV Manami, Sundarban 10. Pay via bKash.',
};

export default async function BusLaunchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const mode = params.mode || params.type || 'bus';
  const fromCity = params.fromCity || params.from || 'Dhaka';
  const toCity = params.toCity || params.to || (mode === 'launch' ? 'Barishal' : "Cox's Bazar");
  const journeyDate = params.journeyDate || params.date || getTodayDateString(0);

  const vehicleType = (mode === 'launch' ? 'launch' : 'bus') as 'bus' | 'launch';
  let initialTrips: BusLaunchTrip[] = [];
  try {
    if (vehicleType === 'launch') {
      initialTrips = await launchProvider.searchLaunches({ vehicleType: 'launch', fromCity, toCity, journeyDate });
    } else {
      initialTrips = await busProvider.searchBuses({ vehicleType: 'bus', fromCity, toCity, journeyDate });
    }
  } catch (e) {
    console.error('Failed to prefetch transport trips on server:', e);
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-brand-navy">Loading seat plans...</p>
          </div>
        </div>
      }
    >
      <BusLaunchResultsClient initialTrips={initialTrips} />
    </Suspense>
  );
}
