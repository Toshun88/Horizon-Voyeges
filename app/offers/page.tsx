import React from 'react';
import prisma from '@/lib/prisma';
import OffersPageClient from './OffersPageClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Travel Deals, Bank Discounts & Promo Codes | Horizon Voyages',
  description: 'Verified flight and hotel promo codes in Bangladesh. Enjoy instant discounts with bKash, Nagad, City Bank AMEX, Eastern Bank, and Standard Chartered.',
};

export default async function OffersPage() {
  const offers = await prisma.offer.findMany({
    orderBy: { validUntil: 'desc' },
  });

  return <OffersPageClient initialOffers={offers} />;
}
