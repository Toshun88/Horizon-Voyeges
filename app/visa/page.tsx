import React, { Suspense } from 'react';
import prisma from '@/lib/prisma';
import VisaPageClient from './VisaPageClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Visa Assistance & eVisa Processing Dhaka, Bangladesh | Horizon Voyages',
  description: 'Expert visa consultation and document processing for Thailand, Malaysia, Singapore, Dubai UAE, UK, USA, Canada, Schengen, and Saudi Arabia. 99% approval rate.',
};

export default async function VisaPage() {
  const visaServices = await prisma.visaService.findMany({
    orderBy: { country: 'asc' },
  });

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm font-bold">Loading visa directory...</div>}>
      <VisaPageClient visaServices={visaServices} />
    </Suspense>
  );
}
