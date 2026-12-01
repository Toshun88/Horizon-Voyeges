'use client';

import React from 'react';
import { BudgetCategoryBreakdown, GroupSummary, TravelerParty } from '@/lib/ai-planner/schemas';
import { Coins, Users, ShieldAlert, PieChart, BedDouble, Bus } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface BudgetPanelProps {
  budget: BudgetCategoryBreakdown;
  travelers: TravelerParty;
  groupSummary?: GroupSummary;
  currency?: 'BDT' | 'USD';
  onToggleCurrency?: () => void;
}

export function BudgetPanel({
  budget,
  travelers,
  groupSummary,
  currency,
  onToggleCurrency,
}: BudgetPanelProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const [localCurrency, setLocalCurrency] = React.useState<'BDT' | 'USD'>(currency || 'BDT');
  const activeCurrency = onToggleCurrency ? currency || 'BDT' : localCurrency;
  const handleToggle = () => {
    if (onToggleCurrency) {
      onToggleCurrency();
    } else {
      setLocalCurrency((prev) => (prev === 'BDT' ? 'USD' : 'BDT'));
    }
  };
  const totalMembers = Math.max(2, travelers.adults + travelers.children);
  const roomsNeeded = groupSummary?.roomsNeeded || Math.ceil(totalMembers / 4);
  const sharingLabel =
    groupSummary?.roomSharing === 'twin'
      ? 'Twin (2/room)'
      : groupSummary?.roomSharing === 'triple'
      ? 'Triple (3/room)'
      : 'Quad (4/room)';

  const isUSD = activeCurrency === 'USD';
  const rate = budget.exchangeRateBDTPerUSD || 122.5;

  const formatCost = (bdt: number, usd?: number) => {
    if (isUSD) {
      const val = usd !== undefined ? usd : Number((bdt / rate).toFixed(2));
      return `$${val.toLocaleString()}`;
    }
    return `৳${bdt.toLocaleString()}`;
  };

  const barColorMap: Record<string, string> = {
    transport: 'bg-blue-500',
    accommodation: 'bg-amber-500',
    activities: 'bg-emerald-500',
    meals: 'bg-rose-500',
    reserve: 'bg-purple-500',
  };

  const rows =
    budget.expenseItems && budget.expenseItems.length > 0
      ? budget.expenseItems.map((item) => ({
          label: item.title,
          description: item.description,
          amount: item.amountBDT,
          barColor: barColorMap[item.category] || 'bg-slate-500',
        }))
      : [
          {
            label: isBn ? 'গ্রুপ পরিবহন (বাস / ট্রেন / লঞ্চ)' : 'Group Transport (Bus / Train / Ship)',
            description: undefined as string | undefined,
            amount: budget.transportBDT,
            barColor: 'bg-blue-500',
          },
          {
            label: isBn
              ? `গ্রুপ আবাসন (${roomsNeeded}টি রুম)`
              : `Group Accommodation (${roomsNeeded} rooms • ${sharingLabel})`,
            description: undefined as string | undefined,
            amount: budget.accommodationBDT,
            barColor: 'bg-amber-500',
          },
          {
            label: isBn ? 'বনফায়ার, সাইটসিয়িং ও অ্যাক্টিভিটি' : 'Bonfire, Sightseeing & Group Games',
            description: undefined as string | undefined,
            amount: budget.activitiesBDT,
            barColor: 'bg-emerald-500',
          },
          {
            label: isBn ? 'গ্রুপ ক্যাটারিং ও খাবার' : 'Group Meals & Catering',
            description: undefined as string | undefined,
            amount: budget.mealsBDT,
            barColor: 'bg-rose-500',
          },
          {
            label: isBn ? 'জরুরি রিজার্ভ ফান্ড (৫%)' : 'Organizer Emergency Reserve (5%)',
            description: undefined as string | undefined,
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
            {isBn ? 'গ্রুপ বাজেট ও জনপ্রতি চাঁদা হিসাব' : 'Group Budget & Per-Person Contribution'}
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

      {/* Main Group Totals Card */}
      <div className="bg-gradient-to-br from-[#0B2545] to-[#134074] rounded-2xl p-5 text-white shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-300 font-medium">
            {isBn ? 'জনপ্রতি সম্ভাব্য চাঁদা (Per Member Fee)' : 'Estimated Per-Person Contribution'}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-brand-orange font-bold bg-white/10 px-2.5 py-0.5 rounded-full">
            <Users className="w-3 h-3" />
            <span>
              {totalMembers} {isBn ? 'জন সদস্য' : 'Members'}
            </span>
          </span>
        </div>
        <div className="text-3xl font-black tracking-tight text-white">
          {formatCost(budget.perPersonBDT, budget.perPersonUSD)}
          <span className="text-sm font-semibold text-slate-300 ml-1.5">/ {isBn ? 'জন' : 'person'}</span>
        </div>
        <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
          <span>{isBn ? `মোট গ্রুপ বাজেট (${totalMembers} জন):` : `Total Group Pool (${totalMembers} members):`}</span>
          <strong className="text-brand-orange text-base font-black">
            {formatCost(budget.totalBDT, budget.totalUSD)}
          </strong>
        </div>
      </div>

      {/* Group Logistics Quick Badges */}
      {groupSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2.5">
            <Bus className="w-4 h-4 text-brand-orange shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Transport Plan</span>
              <span className="font-bold text-slate-800">{groupSummary.transportPlanLabel}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2.5">
            <BedDouble className="w-4 h-4 text-brand-teal shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Hotel Room Allocation</span>
              <span className="font-bold text-slate-800">
                {roomsNeeded} Rooms • {sharingLabel}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Visual Breakdown Bars */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {isBn ? 'খাতভিত্তিক গ্রুপ খরচ' : 'Where Your Group Pool Goes'}
        </h4>

        <div className="space-y-2.5 text-xs">
          {rows.map((row) => {
            const pct = budget.totalBDT > 0 ? Math.min(100, Math.round((row.amount / budget.totalBDT) * 100)) : 0;
            const perMemberRow = Math.round(row.amount / totalMembers);
            return (
              <div key={row.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-slate-700 font-semibold block">{row.label}</span>
                    {row.description && (
                      <span className="text-[11px] text-slate-500 block mt-0.5">{row.description}</span>
                    )}
                  </div>
                  <span className="font-bold text-slate-900 shrink-0">
                    {formatCost(row.amount)}{' '}
                    <span className="text-[10px] font-medium text-slate-500">
                      ({formatCost(perMemberRow)}/p • {pct}%)
                    </span>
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
            ? 'এটি একটি আনুমানিক গ্রুপ বাজেট। কোচ ভাড়া ও হোটেলের আসল গ্রুপ ডিসকাউন্ট বুকিংয়ের সময় চূড়ান্ত হবে।'
            : 'Estimated group budget with quad/triple sharing math. Final coach charter & group hotel discounts are locked at booking.'}
        </p>
      </div>
    </div>
  );
}

export default BudgetPanel;
