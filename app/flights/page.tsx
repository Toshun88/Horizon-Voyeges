import React, { Suspense } from 'react';
import FlightsResultsClient from './FlightsResultsClient';
import { flightProvider } from '@/services';
import type { FlightResult } from '@/services/interfaces';
import { getTodayDateString } from '@/lib/utils';
import { parseMultiCityLegsParam } from '@/lib/transport/flightHelpers';

export const metadata = {
  title: 'Flight Results & Air Ticket Booking | Horizon Voyages',
  description: 'Search, compare, and book domestic and international flights in Bangladesh. Guaranteed lowest airfares, transparent baggage rules, and bKash/Nagad checkout.',
};

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const legs = parseMultiCityLegsParam(params.legs);
  const tripType = (params.tripType as any) || 'oneWay';
  const fromCode = params.from || legs[0]?.from || 'DAC';
  const toCode = params.to || legs[legs.length - 1]?.to || 'CXB';
  const departureDate = params.departureDate || legs[0]?.departureDate || getTodayDateString(0);
  const returnDate = params.returnDate || undefined;
  const cabinClass = (params.cabinClass as any) || 'ECONOMY';
  const adults = parseInt(params.adults || '1', 10);
  const childrenCount = parseInt(params.children || '0', 10);
  const infants = parseInt(params.infants || '0', 10);

  let initialFlights: FlightResult[] = [];
  try {
    initialFlights = await flightProvider.searchFlights({
      from: fromCode,
      to: toCode,
      departureDate,
      returnDate,
      tripType,
      legs: legs.length > 0 ? legs : undefined,
      cabinClass,
      adults,
      children: childrenCount,
      infants,
    });
  } catch (e) {
    console.error('Failed to prefetch flights on server:', e);
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-brand-navy">Searching available airline seats...</p>
          </div>
        </div>
      }
    >
      <FlightsResultsClient initialFlights={initialFlights} />
    </Suspense>
  );
}
