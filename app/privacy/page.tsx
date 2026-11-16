import React from 'react';
import { APP_CONFIG } from '@/lib/constants';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy & Data Protection Policy | Horizon Voyages',
  description: 'Understand how Horizon Voyages collects, safeguards, and processes personal and payment data in compliance with digital privacy standards.',
};

export default function PrivacyPage() {
  return (
    <div className="bg-brand-bg min-h-screen py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-teal uppercase tracking-wider block">
            Privacy & Trust
          </span>
          <h1 className="text-3xl font-extrabold text-brand-navy mt-1">
            Privacy & Data Protection Policy
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Last Updated: November 2026 &bull; Strict Customer Data Confidentiality
          </p>
        </div>

        <div className="text-sm text-slate-700 leading-relaxed space-y-6">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Information We Collect</h2>
            <p>
              To confirm flight reservations, hotel vouchers, and visa applications, {APP_CONFIG.brandName} collects:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
              <li>Full names, title, gender, date of birth, and nationality as stated on official passports or NIDs.</li>
              <li>Passport numbers, expiry dates, and issuing countries for international flights and Umrah packages.</li>
              <li>Contact details: email address, mobile phone number, and residential address in Bangladesh.</li>
              <li>Transaction reference identifiers provided by bKash, Nagad, Rocket, or acquiring merchant banks.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. How Your Data Is Utilized</h2>
            <p>
              Your personal information is strictly transmitted to certified Global Distribution Systems (GDS like Amadeus and Sabre), operating airlines, registered hotels, and relevant government immigration authorities solely for passenger manifests and ticket generation.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Non-Disclosure & Anti-Spam Guarantee</h2>
            <p>
              {APP_CONFIG.brandName} never sells, trades, or leases customer phone numbers or email addresses to third-party telemarketers or unauthorized promotional databases.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Contacting Our Data Protection Officer</h2>
            <p>
              If you wish to review, update, or request deletion of your saved traveler directory records, you may email our privacy compliance team at <strong className="text-brand-navy">{APP_CONFIG.supportEmail}</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
