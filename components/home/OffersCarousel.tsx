'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Tag, Copy, Check, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface OfferItem {
  id: string;
  code: string;
  title: string;
  titleBn: string;
  subtitle: string;
  description: string;
  badge: string;
  partnerName: string;
  validUntil: string;
  category: string;
}

export function OffersCarousel({ offers }: { offers: OfferItem[] }) {
  const { t, locale } = useTranslation();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 3000);
  };

  return (
    <section className="py-12 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-brand-orange text-xs font-bold mb-2">
              <Tag className="w-3.5 h-3.5" />
              <span>Verified Bank & Wallet Discounts</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.dealsTitle')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('home.dealsSubtitle')}
            </p>
          </div>

          <Link
            href="/offers"
            className="inline-flex items-center gap-1 text-sm font-bold text-brand-navy hover:text-brand-orange transition-colors"
          >
            <span>View All Deals (10)</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Horizontal Carousel */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.slice(0, 6).map((offer) => (
            <div
              key={offer.id}
              className="group bg-gradient-to-br from-white to-slate-50/70 rounded-2xl border border-slate-200 hover:border-brand-orange p-5 shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider uppercase bg-brand-navy text-white">
                    {offer.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Until {offer.validUntil}</span>
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-orange transition-colors line-clamp-1">
                  {locale === 'bn' ? offer.titleBn : offer.title}
                </h3>
                <p className="text-xs text-brand-teal font-semibold mt-0.5">
                  {offer.partnerName}
                </p>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                  {offer.description}
                </p>
              </div>

              {/* Coupon Copy Pill */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 uppercase font-medium">Coupon:</span>
                  <code className="px-2.5 py-1 bg-amber-50 text-amber-900 font-mono font-extrabold text-xs rounded border border-amber-200">
                    {offer.code}
                  </code>
                </div>

                <button
                  onClick={() => handleCopy(offer.code)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    copiedCode === offer.code
                      ? 'bg-emerald-600 text-white'
                      : 'bg-brand-orange hover:bg-brand-orange-hover text-white shadow-sm'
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
                      <span>{t('common.copyCode')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default OffersCarousel;
