'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, Calendar, ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface CompactPlannerWidgetProps {
  destinationName: string;
  defaultDurationDays?: number;
  className?: string;
}

export function CompactPlannerWidget({
  destinationName,
  defaultDurationDays = 3,
  className = '',
}: CompactPlannerWidgetProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071E3D] via-[#0B2545] to-[#134074] p-5 sm:p-6 text-white shadow-md border border-white/10 ${className}`}
    >
      {/* Subtle background glow */}
      <div className="absolute -top-12 -right-12 w-36 h-36 bg-brand-orange/20 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-orange/20 border border-brand-orange/30 text-[11px] font-bold text-brand-orange uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? 'এআই ট্রাভেল প্ল্যানার' : 'AI Travel Planner'}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold leading-snug">
            {isBn
              ? `${destinationName}-এ আপনার মনের মতো ভ্রমণ পরিকল্পনা করুন`
              : `Customize your dream ${destinationName} trip with AI`}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200">
            {isBn
              ? 'বাস্তব ফ্লাইট, হোটেল ও পরিবহন ভাড়ার সাথে সম্পূর্ণ নিজস্ব ডে-বাই-ডে রুটিন পান চোখের পলকে।'
              : 'Grounded in live flight, hotel, and transport inventory with exact budget calculations.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
          <Link
            href={`/planner?destination=${encodeURIComponent(destinationName)}&duration=${defaultDurationDays}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-brand-orange to-amber-500 hover:from-amber-500 hover:to-brand-orange text-brand-navy font-bold text-xs sm:text-sm shadow-md transition-all transform active:scale-95 whitespace-nowrap min-h-[44px]"
          >
            <Sparkles className="w-4 h-4 fill-current" />
            <span>{isBn ? 'এআই দিয়ে ট্রিপ সাজান' : `Plan ${destinationName} Trip`}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-4 text-[11px] text-slate-300">
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" />
          <span>{isBn ? '১০০% প্রামাণ্য তথ্য' : 'Zero Hallucinated Fares'}</span>
        </span>
        <span>&bull;</span>
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-amber-300" />
          <span>{isBn ? 'ফ্রি ও তাৎক্ষণিক' : 'Instant & Free to Explore'}</span>
        </span>
      </div>
    </div>
  );
}

export default CompactPlannerWidget;
