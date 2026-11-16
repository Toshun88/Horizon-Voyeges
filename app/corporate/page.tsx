import React from 'react';
import CorporateClient from './CorporateClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Corporate Travel Management & Enterprise Solutions | Horizon Voyages',
  description: 'Enterprise corporate ticketing, interest-free credit lines, automated NBR VAT chalans, and dedicated account managers for businesses in Bangladesh.',
};

export default function CorporatePage() {
  return <CorporateClient />;
}
