import React from 'react';
import { APP_CONFIG } from '@/lib/constants';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | Horizon Voyages',
  description: 'Understand airline cancellation fees, hotel cancellation timelines, and MFS refund processing windows on Horizon Voyages.',
};

export default function RefundPolicyPage() {
  return (
    <div className="bg-brand-bg min-h-screen py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-8">
        <div>
          <span className="text-xs font-bold text-rose-600 uppercase tracking-wider block">
            Customer Assurance
          </span>
          <h1 className="text-3xl font-extrabold text-brand-navy mt-1">
            Refund & Cancellation Policy
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Transparent Procedures &bull; Fast-Track MFS Refund Settlements
          </p>
        </div>

        <div className="text-sm text-slate-700 leading-relaxed space-y-6">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Domestic Flights in Bangladesh</h2>
            <p>
              Cancellation and date change requests must be initiated at least 24 hours prior to scheduled departure. Applicable fees:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
              <li><strong>Biman Bangladesh, US-Bangla, Novoair, Air Astra</strong>: Standard airline cancellation fee of BDT 1,000 to BDT 1,500 per sector + Horizon administrative fee of BDT 300.</li>
              <li>Refundable tickets will have the remaining balance credited back to your original payment method.</li>
              <li>Promotional flash-sale fares designated as "Non-Refundable" at time of purchase cannot be refunded except for government airport taxes.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Hotel & Resort Cancellation Timeline</h2>
            <p>
              Free cancellation is honored on all verified rooms up to 48 hours prior to check-in date. Cancellations requested within 24 to 48 hours of check-in will be subject to a one-night room charge penalty by the property. No-shows on day of check-in are 100% non-refundable.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Holiday & Umrah Packages</h2>
            <p>
              Because holiday packages bundle non-refundable airline group blocks and hotel contracts, cancellations made more than 14 days prior to departure receive an 80% refund. Cancellations within 7 to 14 days receive a 50% refund. Umrah visa and Saudi medical insurance fees cannot be refunded once issued by the Saudi Ministry of Hajj.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Refund Settlement Windows</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <strong className="block text-slate-900 mb-0.5">bKash, Nagad & Rocket</strong>
                <p>Settled within 3 to 5 business days directly into your MFS wallet.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <strong className="block text-slate-900 mb-0.5">Credit / Debit Cards</strong>
                <p>Settled within 7 to 10 banking days depending on your issuing bank.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
