import React from 'react';
import type { Metadata } from 'next';
import PlannerClient from './PlannerClient';

export const metadata: Metadata = {
  title: 'AI Travel Planner | Horizon Voyages - Grounded Itineraries & Booking',
  description:
    'Plan customized domestic and international trips with Horizon Voyages AI Travel Architect. Grounded in live flights, hotels, trains, and verified budgets.',
};

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; duration?: string }>;
}) {
  const { destination, duration } = await searchParams;
  const initialDuration = duration ? parseInt(duration, 10) : 3;

  return (
    <PlannerClient
      initialDestination={destination || ''}
      initialDurationDays={isNaN(initialDuration) ? 3 : initialDuration}
    />
  );
}
