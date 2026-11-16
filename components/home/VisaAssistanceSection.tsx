'use client';

import React from 'react';
import Link from 'next/link';
import { FileCheck, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';

const TOP_VISA_COUNTRIES = [
  { country: 'Thailand', flag: '🇹🇭', processing: '4-6 Days', fee: 7000, type: 'Tourist Visa' },
  { country: 'Malaysia', flag: '🇲🇾', processing: '3-5 Days', fee: 8000, type: 'Official eVisa' },
  { country: 'Singapore', flag: '🇸🇬', processing: '5-7 Days', fee: 6800, type: 'eVisa + Sponsor' },
  { country: 'United Arab Emirates', flag: '🇦🇪', processing: '24-48 Hours', fee: 13000, type: '30-Day Express' },
  { country: 'Saudi Arabia', flag: '🇸🇦', processing: '24 Hours', fee: 18500, type: 'Umrah & Tourist' },
  { country: 'United Kingdom', flag: '🇬🇧', processing: '15 Days', fee: 22000, type: 'Standard Visitor' },
];

export function VisaAssistanceSection() {
  const { t, currency, locale } = useTranslation();

  return (
    <section className="py-14 bg-brand-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-brand-teal-dark text-xs font-bold mb-2">
              <FileCheck className="w-3.5 h-3.5 text-brand-teal" />
              <span>99.2% Visa Approval Rate</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.visaSectionTitle')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('home.visaSectionSub')}
            </p>
          </div>

          <Link
            href="/visa"
            className="inline-flex items-center gap-1 text-sm font-bold text-brand-navy hover:text-brand-orange transition-colors"
          >
            <span>Check All Countries (10+)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 6 Country Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TOP_VISA_COUNTRIES.map((visa) => (
            <div
              key={visa.country}
              className="bg-white rounded-2xl border border-slate-200/80 hover:border-brand-teal p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-3xl">{visa.flag}</span>
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md">
                    <Clock className="w-3 h-3 text-brand-teal" />
                    <span>{visa.processing}</span>
                  </span>
                </div>

                <h3 className="font-bold text-brand-navy text-base mt-2">
                  {visa.country}
                </h3>
                <p className="text-xs text-slate-500">{visa.type}</p>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal shrink-0" />
                    <span>Document Checklist & Audit</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal shrink-0" />
                    <span>Verified Flight & Hotel Itinerary</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">All-in Fee</span>
                  <span className="text-base font-extrabold text-brand-navy">
                    {formatPrice(visa.fee, currency, locale)}
                  </span>
                </div>

                <Link
                  href={`/visa?country=${encodeURIComponent(visa.country)}`}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-50 hover:bg-brand-teal text-brand-teal-dark hover:text-white text-xs font-bold transition-colors"
                >
                  View Checklist
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default VisaAssistanceSection;
