'use client';

import React from 'react';
import { BudgetCategoryBreakdown, TravelerParty } from '@/lib/ai-planner/schemas';
import { Coins, Users, ShieldAlert, PieChart } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface BudgetPanelProps {
  budget: BudgetCategoryBreakdown;
  travelers: TravelerParty;
  currency?: 'BDT' | 'USD';
  onToggleCurrency?: () => void;
}

export function BudgetPanel({
  budget,
  travelers,
  currency,
  onToggleCurrency,
}: BudgetPanelProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const [localCurrency, setLocalCurrency] = React.useState<'BDT' | 'USD'>(currency || 'BDT');
  const activeCurrency = onToggleCurrency ? (currency || 'BDT') : localCurrency;
  const handleToggle = () => {
    if (onToggleCurrency) {
      onToggleCurrency();
    } else {
      setLocalCurrency((prev) => (prev === 'BDT' ? 'USD' : 'BDT'));
    }
  };
  const totalTravelers = Math.max(1, travelers.adults + travelers.children);

  const isUSD = activeCurrency === 'USD';
  const rate = budget.exchangeRateBDTPerUSD || 122.5;

  const formatCost = (bdt: number, usd?: number) => {
    if (isUSD) {
      const val = usd !== undefined ? usd : Number((bdt / rate).toFixed(2));
      return `$${val.toLocaleString()}`;
    }
    return `৳${bdt.toLocaleString()}`;
  };

  const rows = [
    {
      label: isBn ? 'যাতায়াত ও পরিবহন' : 'Transport & Flights',
      amount: budget.transportBDT,
      barColor: 'bg-blue-500',
    },
    {
      label: isBn ? 'হোটেল ও রিসোর্ট' : 'Hotel & Stay',
      amount: budget.accommodationBDT,
      barColor: 'bg-amber-500',
    },
    {
      label: isBn ? 'ঘোরাঘুরি ও অ্যাক্টিভিটি' : 'Activities & Sightseeing',
      amount: budget.activitiesBDT,
      barColor: 'bg-emerald-500',
    },
    {
      label: isBn ? 'খাবার ও রেস্তোরাঁ' : 'Food & Dining',
      amount: budget.mealsBDT,
      barColor: 'bg-rose-500',
    },
    {
      label: isBn ? 'জরুরি ফান্ড ও ফি (৫%)' : 'Buffer & Service Fees (5%)',
      amount: budget.contingencyAndFeesBDT,
      barColor: 'bg-purple-500',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <PieChart className="w-5 h-5 text-brand-navy" />
          <h3 className="font-extrabold text-base text-brand-navy">
            {isBn ? 'আনুমানিক খরচের হিসাব' : 'Estimated Cost Breakdown'}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleToggle}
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
            {isBn ? 'সর্বমোট আনুমানিক খরচ' : 'Estimated Total Trip Cost'}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-brand-orange font-bold bg-white/10 px-2.5 py-0.5 rounded-full">
            <Users className="w-3 h-3" />
            <span>
              {totalTravelers} {isBn ? 'জন' : `Traveler${totalTravelers > 1 ? 's' : ''}`}
            </span>
          </span>
        </div>
        <div className="text-3xl font-black tracking-tight text-white">
          {formatCost(budget.totalBDT, budget.totalUSD)}
        </div>
        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-200">
          <span>{isBn ? 'জনপ্রতি আনুমানিক:' : 'Per Person Estimate:'}</span>
          <strong className="text-brand-teal text-sm font-black">
            {formatCost(budget.perPersonBDT, budget.perPersonUSD)}
          </strong>
        </div>
      </div>

      {/* Visual Breakdown Bars */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {isBn ? 'খাতভিত্তিক খরচ' : 'Where Your Budget Goes'}
        </h4>

        <div className="space-y-2.5 text-xs">
          {rows.map((row) => {
            const pct = budget.totalBDT > 0 ? Math.min(100, Math.round((row.amount / budget.totalBDT) * 100)) : 0;
            return (
              <div key={row.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 font-semibold">{row.label}</span>
                  <span className="font-bold text-slate-900">
                    {formatCost(row.amount)}{' '}
                    <span className="text-[10px] font-medium text-slate-400">({pct}%)</span>
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${row.barColor}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60 text-[11px] text-amber-900 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {isBn
            ? 'এটি একটি আনুমানিক বাজেট। আসল ভাড়া বুকিংয়ের সময় নিশ্চিত করা হবে।'
            : 'Estimated budget based on current Horizon prices. Final fare is confirmed at checkout.'}
        </p>
      </div>
    </div>
  );
}

export default BudgetPanel;
