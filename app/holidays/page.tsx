import React, { Suspense } from 'react';
import prisma from '@/lib/prisma';
import HolidaysResultsClient from './HolidaysResultsClient';

export const revalidate = 60;

export const metadata = {
  title: 'Holiday Tour Packages Bangladesh & International | Horizon Voyages',
  description: 'Explore Cox\'s Bazar, Sajek Valley, Sreemangal tea estates, Sundarbans, Thailand, Dubai, Singapore, Nepal, and Umrah tour packages. All-inclusive flights, resorts, and guided sightseeing.',
};

export default async function HolidaysPage() {
  const packages = await prisma.package.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm font-bold">Loading holiday packages...</div>}>
      <HolidaysResultsClient packages={packages} />
    </Suspense>
  );
}
