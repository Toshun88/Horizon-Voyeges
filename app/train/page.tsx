import React, { Suspense } from 'react';
import TrainResultsClient from './TrainResultsClient';
import { TrainService } from '@/services/train/trainService';
import { getTodayDateString } from '@/lib/utils';

export const metadata = {
  title: 'Bangladesh Railway Intercity Train Timetable & Tickets | Subarna, Cox\'s Bazar Express | Horizon Voyages',
  description: 'Official Bangladesh Railway train schedules, station stoppages, and verified fare matrix. Subarna Express, Cox\'s Bazar Express, Mohanagar, Turna Express, Parabat. Assisted e-ticketing.',
};

export default async function TrainPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const fromStation = params.from || params.fromStation || 'Dhaka (Kamalapur)';
  const toStation = params.to || params.toStation || 'Chattogram';
  const journeyDate = params.date || params.journeyDate || getTodayDateString(0);
  const seatClass = params.class || params.seatClass || undefined;

  let initialTrains: any[] = [];
  try {
    initialTrains = await TrainService.searchTrains({
      fromStation,
      toStation,
      journeyDate,
      seatClass,
    });
  } catch (e) {
    console.error('Failed to prefetch trains on server:', e);
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-brand-navy">Loading official Bangladesh Railway timetables...</p>
          </div>
        </div>
      }
    >
      <TrainResultsClient initialTrains={initialTrains} />
    </Suspense>
  );
}
