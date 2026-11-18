'use client';

import React, { useState } from 'react';
import { Tag, Copy, Check, Clock, ShieldCheck, Filter } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

export function OffersPageClient({ initialOffers }: { initialOffers: any[] }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'ALL' | 'FLIGHT' | 'HOTEL' | 'HOLIDAY'>('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 3000);
  };

  const filteredOffers = initialOffers.filter((o) => {
    if (filter === 'ALL') return true;
    return o.category === filter || o.category === 'ALL';
  });

  const getCount = (catId: string) => {
    if (catId === 'ALL') return initialOffers.length;
    return initialOffers.filter((o) => o.category === catId || o.category === 'ALL').length;
  };

  const filterTabs = [
    { id: 'ALL', label: `All Offers (${getCount('ALL')})` },
    { id: 'FLIGHT', label: `Flight Discounts (${getCount('FLIGHT')})` },
    { id: 'HOTEL', label: `Hotel & Resort Deals (${getCount('HOTEL')})` },
    { id: 'HOLIDAY', label: `Holiday Package Offers (${getCount('HOLIDAY')})` },
  ];

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      <div className="bg-brand-navy text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-brand-orange text-xs font-bold uppercase tracking-wider mb-2">
            <Tag className="w-3.5 h-3.5" />
            <span>Exclusive Travel Deals & Bank Partnerships</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            Deals, Discounts & Promo Codes
          </h1>
          <p className="text-slate-300 text-sm mt-2 max-w-xl">
            Save up to 15% instant cashback with bKash, Nagad, City Bank AMEX, Standard Chartered, and Eastern Bank credit cards.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-8 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          {filterTabs.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                filter === cat.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOffers.map((offer) => (
            <div
              key={offer.id}
              className="bg-white rounded-3xl border border-slate-200 hover:border-brand-orange p-6 shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider uppercase bg-brand-navy text-white">
                    {offer.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Valid until {offer.validUntil}</span>
                  </span>
                </div>

                <h3 className="font-extrabold text-slate-900 text-lg">
                  {offer.title}
                </h3>
                <span className="text-xs font-bold text-brand-teal block mt-1">
                  Partner: {offer.partnerName}
                </span>

                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  {offer.description}
                </p>

                {offer.terms && (
                  <p className="text-[11px] text-slate-400 mt-3 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    Terms: {offer.terms}
                  </p>
                )}
              </div>

              {/* Coupon Copy Pill */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 uppercase font-medium">Promo:</span>
                  <code className="px-3 py-1 bg-amber-50 text-amber-900 font-mono font-extrabold text-xs rounded border border-amber-200">
                    {offer.code}
                  </code>
                </div>

                <button
                  onClick={() => handleCopy(offer.code)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    copiedCode === offer.code
                      ? 'bg-emerald-600 text-white'
                      : 'bg-brand-orange hover:bg-brand-orange-hover text-white'
                  }`}
                >
                  {copiedCode === offer.code ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default OffersPageClient;
