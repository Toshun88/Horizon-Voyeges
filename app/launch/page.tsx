import React, { Suspense } from 'react';
import LaunchResultsClient from './LaunchResultsClient';
import { LaunchService } from '@/services/launch/launchService';
import { getTodayDateString } from '@/lib/utils';

export const metadata = {
  title: 'Launch Cabin Booking Bangladesh | Sadarghat to Barishal, Bhola, Patuakhali | Horizon Voyages',
  description: 'Book verified river vessel VIP cabins and deck tickets across Bangladesh waterways. MV Manami, MV Sundarban 10, Parabat. Instant confirmation.',
};

export default async function LaunchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const fromCity = params.from || params.fromCity || 'Dhaka';
  const toCity = params.to || params.toCity || 'Barishal';
  const journeyDate = params.date || params.journeyDate || getTodayDateString(0);
  const cabinClass = params.cabinClass || undefined;

  let initialVoyages: any[] = [];
  try {
    initialVoyages = await LaunchService.searchLaunches({ fromCity, toCity, journeyDate, cabinClass });
  } catch (e) {
    console.error('Failed to prefetch launch voyages on server:', e);
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-teal border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-brand-navy">Loading verified river vessel voyages...</p>
          </div>
        </div>
      }
    >
      <LaunchResultsClient initialVoyages={initialVoyages} />
    </Suspense>
  );
}
