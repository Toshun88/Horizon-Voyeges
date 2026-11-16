import React from 'react';
import { APP_CONFIG } from '@/lib/constants';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms and Conditions | Horizon Voyages',
  description: 'Official terms and conditions for flight bookings, hotel reservations, packages and user agreements on Horizon Voyages.',
};

export default function TermsPage() {
  return (
    <div className="bg-brand-bg min-h-screen py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-orange uppercase tracking-wider block">
            Legal & Compliance
          </span>
          <h1 className="text-3xl font-extrabold text-brand-navy mt-1">
            Terms & Conditions of Service
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Last Updated: November 2026 &bull; Effective for all transactions
          </p>
        </div>

        <div className="text-sm text-slate-700 leading-relaxed space-y-6">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Acceptance of Terms</h2>
            <p>
              By accessing, browsing, or completing a transaction on {APP_CONFIG.brandName} (the "Platform", "we", "us"), you acknowledge that you have read, understood, and agreed to be legally bound by these Terms and Conditions and our Privacy Policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Regulatory Accreditation</h2>
            <p>
              {APP_CONFIG.brandName} is an officially accredited Online Travel Agency (OTA) operating under the Civil Aviation Authority of Bangladesh (CAAB License: {APP_CONFIG.civilAviationLicense}) and international IATA numeric registration ({APP_CONFIG.iataAccreditation}).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Airline Ticketing & Baggage Policies</h2>
            <p>
              All air carriage contracts are issued subject to the conditions of carriage of the operating airline (including Biman Bangladesh Airlines, US-Bangla Airlines, Novoair, Air Astra, Emirates, Saudia, and international partner carriers). The passenger is solely responsible for ensuring passport validity of at least six (6) months prior to international departure and possessing valid entry/transit visas.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Hotel & Resort Reservations</h2>
            <p>
              Hotel check-in times (standard 14:00) and check-out times (standard 12:00 PM) must be adhered to. Any damages or incidental mini-bar expenses incurred at the property are the sole financial responsibility of the registered guest. Valid government photo identification (NID or Passport) is mandatory upon arrival.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Payment Gateway & Security</h2>
            <p>
              All monetary payments processed through our designated mobile financial service (MFS) partners (bKash, Nagad, Rocket) and domestic/international card networks are secured with 256-bit SSL encryption. We do not store full payment card CVV numbers on our servers.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
