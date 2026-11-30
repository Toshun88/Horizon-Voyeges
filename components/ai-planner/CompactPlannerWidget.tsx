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
            <span>{isBn ? 'এআই গ্রুপ ট্যুর প্ল্যানার' : 'AI Group & Rag Tour Planner'}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold leading-snug">
            {isBn
              ? `${destinationName}-এ আপনার বিশ্ববিদ্যালয়ের র‍্যাগ বা গ্রুপ ট্যুর সাজান`
              : `Organizing a Rag Tour or Group Trip to ${destinationName}?`}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200">
            {isBn
              ? 'ব্যাচ বা গ্রুপের সদস্য সংখ্যা, রুম শেয়ারিং ও জনপ্রতি চাঁদার হিসাবসহ পূর্ণাঙ্গ রুটিন তৈরি করুন।'
              : 'Plan a day-by-day group schedule, room-sharing allocation, and per-person budget in seconds.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
          <Link
            href={`/planner?destination=${encodeURIComponent(destinationName)}&duration=${defaultDurationDays}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-brand-orange to-amber-500 hover:from-amber-500 hover:to-brand-orange text-brand-navy font-bold text-xs sm:text-sm shadow-md transition-all transform active:scale-95 whitespace-nowrap min-h-[44px]"
          >
            <Sparkles className="w-4 h-4 fill-current" />
            <span>{isBn ? 'গ্রুপ ট্যুর সাজান' : `Plan ${destinationName} Group`}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-4 text-[11px] text-slate-300">
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" />
          <span>{isBn ? 'জনপ্রতি চাঁদা হিসাব' : 'Per-Person Cost Breakdown'}</span>
        </span>
        <span>•</span>
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-amber-300" />
          <span>{isBn ? 'ব্যাচ প্রোপোজাল PDF' : 'Shareable Group Proposal'}</span>
        </span>
      </div>
    </div>
  );
}

export default CompactPlannerWidget;
