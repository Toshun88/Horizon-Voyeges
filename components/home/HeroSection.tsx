'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import SearchCard from '@/components/search/SearchCard';
import { useTranslation } from '@/lib/translations';
import { Star, Users, PhoneCall, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';

export function HeroSection() {
  const { t } = useTranslation();

  return (
    <section className="relative bg-gradient-to-b from-[#071E3D] via-[#0B2545] to-[#134074] text-white pt-8 pb-16 md:pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Background imagery with responsive next/image, priority LCP */}
      <div className="absolute inset-0 z-0 opacity-25 mix-blend-overlay pointer-events-none">
        <Image
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=75"
          alt="Horizon Voyages travel background"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {/* Subtle grid pattern */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F5A623_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Hero Top Title & Trust Pill */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-slate-200 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-brand-teal animate-ping" />
            <span className="text-brand-orange font-bold">Bangladesh's Trusted OTA</span>
            <span className="hidden sm:inline">&bull;</span>
            <span className="hidden sm:inline">bKash, Nagad & Card Accepted</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
            {t('home.heroTitle')}
          </h1>

          <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {t('home.heroSubtitle')}
          </p>

          <div className="pt-2">
            <Link
              href="/planner"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-brand-orange to-orange-500 hover:from-orange-500 hover:to-amber-500 text-brand-navy font-black text-xs sm:text-sm shadow-lg hover:shadow-orange-500/20 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 fill-current text-brand-navy animate-pulse" />
              <span>{t('home.planWithAi') || 'Plan My Trip with AI'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Tabbed Search Card */}
        <div className="w-full max-w-5xl mx-auto min-w-0">
          <SearchCard />
        </div>

        {/* Under-Search Quick Stats Bar */}
        <div className="mt-8 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 text-center">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-slate-300 text-[11px] sm:text-xs md:text-sm font-medium">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-orange shrink-0" />
            <span>500k+ Happy Flyers</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-slate-300 text-[11px] sm:text-xs md:text-sm font-medium">
            <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-teal fill-current shrink-0" />
            <span>4.9 / 5 Guest Rating</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-slate-300 text-[11px] sm:text-xs md:text-sm font-medium">
            <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
            <span>100% Refund Guarantee</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-slate-300 text-[11px] sm:text-xs md:text-sm font-medium">
            <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
            <span>24/7 Priority Hotline</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
