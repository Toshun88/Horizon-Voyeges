'use client';

import React from 'react';
import { BudgetCategoryBreakdown, TravelerParty } from '@/lib/ai-planner/schemas';
import { Coins, Users, ShieldAlert, Sparkles, PieChart } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface BudgetPanelProps {
  budget: BudgetCategoryBreakdown;
  travelers: TravelerParty;
  currency: 'BDT' | 'USD';
  onToggleCurrency: () => void;
}

export function BudgetPanel({
  budget,
  travelers,
  currency,
  onToggleCurrency,
}: BudgetPanelProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const totalTravelers = travelers.adults + travelers.children;

  const isUSD = currency === 'USD';
  const rate = budget.exchangeRateBDTPerUSD || 122.5;

  const formatCost = (bdt: number, usd?: number) => {
    if (isUSD) {
      const val = usd !== undefined ? usd : Number((bdt / rate).toFixed(2));
      return `$${val.toLocaleString()}`;
    }
    return `৳${bdt.toLocaleString()}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
      {/* Header & Currency Switch */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <PieChart className="w-5 h-5 text-brand-navy" />
          <h3 className="font-extrabold text-base text-brand-navy">
            {isBn ? 'স্বচ্ছ বাজেট হিসাব' : 'Deterministic Budget'}
          </h3>
        </div>
        <button
          onClick={onToggleCurrency}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:border-brand-orange hover:text-brand-orange transition-all bg-slate-50 cursor-pointer"
          title="Switch BDT / USD"
        >
          <Coins className="w-3.5 h-3.5 text-brand-orange" />
          <span>{isUSD ? 'USD ($)' : 'BDT (৳)'}</span>
        </button>
      </div>

      {/* Main Totals Card */}
      <div className="bg-gradient-to-br from-[#0B2545] to-[#134074] rounded-2xl p-5 text-white shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-300 font-medium">
            {isBn ? 'সর্বমোট আনুমানিক খরচ' : 'Estimated Total Cost'}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-brand-orange font-bold bg-white/10 px-2.5 py-0.5 rounded-full">
            <Users className="w-3 h-3" />
            <span>
              {totalTravelers} {isBn ? 'জন ভ্রমণকারী' : `Traveler${totalTravelers > 1 ? 's' : ''}`}
            </span>
          </span>
        </div>
        <div className="text-3xl font-black tracking-tight text-white">
          {formatCost(budget.totalBDT, budget.totalUSD)}
        </div>
        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-200">
          <span>{isBn ? 'জনপ্রতি খরচ:' : 'Per Person Figure:'}</span>
          <strong className="text-brand-teal text-sm font-black">
            {formatCost(budget.perPersonBDT, budget.perPersonUSD)}
          </strong>
        </div>
      </div>

      {/* Category Breakdown Progress/List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {isBn ? 'খাতভিত্তিক বিভাজন' : 'Category Breakdown'}
        </h4>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-600 font-medium flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span>{isBn ? 'যাতায়াত ও পরিবহন (ফ্লাইট/বাস/ট্রেন)' : 'Transport & Flights'}</span>
            </span>
            <span className="font-bold text-slate-900">{formatCost(budget.transportBDT)}</span>
          </div>

          <div className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-600 font-medium flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>{isBn ? 'হোটেল ও রিসোর্ট আবাসন' : 'Accommodation'}</span>
            </span>
            <span className="font-bold text-slate-900">{formatCost(budget.accommodationBDT)}</span>
          </div>

          <div className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-600 font-medium flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>{isBn ? 'দর্শনীয় স্থান ও অ্যাক্টিভিটি' : 'Activities & Sightseeing'}</span>
            </span>
            <span className="font-bold text-slate-900">{formatCost(budget.activitiesBDT)}</span>
          </div>

          <div className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-600 font-medium flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>{isBn ? 'খাবার ও রেস্তোরাঁ' : 'Food & Dining'}</span>
            </span>
            <span className="font-bold text-slate-900">{formatCost(budget.mealsBDT)}</span>
          </div>

          <div className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-600 font-medium flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
              <span>{isBn ? 'জরুরি ফান্ড ও সেবামূল্য (৫%)' : 'Contingency & Fees (5%)'}</span>
            </span>
            <span className="font-bold text-slate-900">{formatCost(budget.contingencyAndFeesBDT)}</span>
          </div>
        </div>
      </div>

      {/* Honest Labeling Footer */}
      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60 text-[11px] text-amber-900 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {isBn
            ? 'এআই-অনুমানকৃত বাজেট। প্রকৃত ভাড়া বুকিং মুহূর্তে আসনের প্রাপ্যতা অনুযায়ী নিশ্চিত হয়।'
            : 'AI-generated calculation based on real historical benchmarks and live search quotes. Confirmed at booking.'}
        </p>
      </div>
    </div>
  );
}

export default BudgetPanel;
