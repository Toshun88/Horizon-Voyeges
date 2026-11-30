import React from 'react';
import type { Metadata } from 'next';
import PlannerClient from './PlannerClient';

export const metadata: Metadata = {
  title: 'AI Trip Planner | Horizon Voyages',
  description:
    'Plan domestic and international trips in seconds with a day-by-day schedule, real flights and hotels, and clear budget estimates.',
};

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; duration?: string; tripId?: string }>;
}) {
  const { destination, duration, tripId } = await searchParams;
  const initialDuration = duration ? parseInt(duration, 10) : 3;

  return (
    <PlannerClient
      initialDestination={destination || ''}
      initialDurationDays={isNaN(initialDuration) ? 3 : initialDuration}
      initialTripId={tripId || null}
    />
  );
}
