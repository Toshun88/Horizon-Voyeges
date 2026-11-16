'use client';

import React from 'react';

const AIRLINES = [
  'Biman Bangladesh Airlines',
  'US-Bangla Airlines',
  'Novoair',
  'Air Astra',
  'Emirates',
  'Qatar Airways',
  'Singapore Airlines',
  'Saudia',
  'Thai Airways',
  'Malaysia Airlines',
  'IndiGo',
  'Air Arabia',
];

const PAYMENTS = [
  { name: 'bKash', color: 'text-[#D12053]', bg: 'bg-[#D12053]/10' },
  { name: 'Nagad', color: 'text-[#E84D0E]', bg: 'bg-[#E84D0E]/10' },
  { name: 'Rocket', color: 'text-[#8C3494]', bg: 'bg-[#8C3494]/10' },
  { name: 'VISA', color: 'text-[#1A1F71]', bg: 'bg-[#1A1F71]/10' },
  { name: 'Mastercard', color: 'text-[#EB001B]', bg: 'bg-[#EB001B]/10' },
  { name: 'American Express', color: 'text-[#006FCF]', bg: 'bg-[#006FCF]/10' },
  { name: 'City Bank AMEX', color: 'text-[#004B8D]', bg: 'bg-[#004B8D]/10' },
  { name: 'Eastern Bank (EBL)', color: 'text-[#005B94]', bg: 'bg-[#005B94]/10' },
  { name: 'Standard Chartered', color: 'text-[#009A44]', bg: 'bg-[#009A44]/10' },
  { name: 'BRAC Bank', color: 'text-[#002D62]', bg: 'bg-[#002D62]/10' },
];

export function PartnersMarquee() {
  return (
    <section className="py-10 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Airlines Strip */}
        <div>
          <span className="block text-center text-xs uppercase font-extrabold text-slate-400 tracking-wider mb-4">
            Official Ticketing Partner with Leading Airlines
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
            {AIRLINES.map((al) => (
              <div
                key={al}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-sm hover:border-brand-navy hover:text-brand-navy transition-colors whitespace-nowrap"
              >
                {al}
              </div>
            ))}
          </div>
        </div>

        {/* Payment Partners Strip */}
        <div className="pt-4 border-t border-slate-200/80">
          <span className="block text-center text-xs uppercase font-extrabold text-slate-400 tracking-wider mb-4">
            100% Secure Local & Global Payment Gateways
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4">
            {PAYMENTS.map((pm) => (
              <div
                key={pm.name}
                className={`px-4 py-2 rounded-xl bg-white border border-slate-200 font-extrabold text-xs shadow-sm flex items-center gap-2 hover:shadow-md transition-shadow`}
              >
                <span className={`w-2 h-2 rounded-full ${pm.bg}`} />
                <span className={pm.color}>{pm.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default PartnersMarquee;
