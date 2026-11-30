import React from 'react';
import type { Metadata } from 'next';
import PlannerClient from './PlannerClient';

export const metadata: Metadata = {
  title: 'AI Group & University Rag Tour Planner | Horizon Voyages',
  description:
    'Plan university rag tours, department study tours, batch reunions, and group excursions in seconds with per-person contribution math, reserved transport, and printable proposals.',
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
