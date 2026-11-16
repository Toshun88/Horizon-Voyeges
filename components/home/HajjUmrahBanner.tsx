'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Moon, Award, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';

export function HajjUmrahBanner() {
  const { t, currency, locale } = useTranslation();

  return (
    <section className="py-14 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#051622] via-[#0B2545] to-[#134074] text-white p-8 sm:p-12 shadow-2xl border border-slate-700">
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#F5A623_1px,transparent_1px)] [background-size:16px_16px]" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-brand-orange border border-amber-400/30 text-xs font-bold">
                <Moon className="w-3.5 h-3.5 fill-current" />
                <span>Govt. Approved & Saudi Ministry Authorized Agent</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                {t('home.hajjUmrahTitle')}
              </h2>

              <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {t('home.hajjUmrahSub')}
              </p>

              {/* 3 Pillars Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                <div className="flex items-center gap-2.5 bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
                  <ShieldCheck className="w-5 h-5 text-brand-teal shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">
                    5-Star Clock Tower Hotels (50m from Haram)
                  </span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
                  <Award className="w-5 h-5 text-brand-orange shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">
                    Direct Saudia & Biman Flights with Zamzam
                  </span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
                  <Moon className="w-5 h-5 text-amber-300 shrink-0" />
                  <span className="text-xs font-semibold text-slate-200">
                    Experienced Islamic Scholar Guidance
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-center bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10">
              <span className="text-xs uppercase tracking-wider text-slate-300 font-medium">
                10-Day Essential & 14-Day VIP
              </span>
              <div className="mt-1 mb-4">
                <span className="text-xs text-slate-300 block">Packages from</span>
                <span className="text-3xl font-extrabold text-brand-orange">
                  {formatPrice(125000, currency, locale)}
                </span>
                <span className="text-xs text-slate-300 block">per pilgrim all-inclusive</span>
              </div>

              <Link
                href="/holidays?type=umrah"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95"
              >
                <span>{t('home.exploreUmrah')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HajjUmrahBanner;
