'use client';

import React, { useState } from 'react';
import { RealOption, TripPlan } from '@/lib/ai-planner/schemas';
import {
  Plane,
  Building2,
  Bus,
  Train,
  Palmtree,
  Ship,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Banknote,
  MapPin,
  Users,
  CheckCircle2,
  Receipt,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import {
  buildGroupTourExpenseBreakdown,
  getBusTerminalLabel,
} from '@/lib/transport/cityTerminals';

interface LiveOptionsPanelProps {
  plan?: TripPlan | null;
  options: RealOption[];
  tripId: string;
  onBookOption: (option: RealOption) => void;
  onBookGroupTour?: () => void;
  bookingLoadingId?: string | null;
}

export function LiveOptionsPanel({
  plan,
  options,
  onBookOption,
  onBookGroupTour,
  bookingLoadingId,
}: LiveOptionsPanelProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const [filterType, setFilterType] = useState<string>('ALL');

  const availableTypes = ['ALL', ...Array.from(new Set(options.map((o) => o.productType)))];
  const filtered =
    filterType === 'ALL' ? options : options.filter((o) => o.productType === filterType);

  const memberCount = plan
    ? Math.max(2, plan.travelers.adults + plan.travelers.children)
    : 30;
  const originCity = plan?.origin || 'Dhaka';
  const destCity = plan?.practicalInfo?.destinationName || "Cox's Bazar";
  const originTerminal =
    plan?.groupSummary?.originTerminal || getBusTerminalLabel(originCity, 'boarding');
  const destinationTerminal =
    plan?.groupSummary?.destinationTerminal || getBusTerminalLabel(destCity, 'dropping');

  const expenseItems =
    plan?.budget?.expenseItems && plan.budget.expenseItems.length > 0
      ? plan.budget.expenseItems
      : buildGroupTourExpenseBreakdown({
          origin: originCity,
          destination: destCity,
          durationDays: plan?.durationDays || 3,
          memberCount,
          roomSharing: plan?.groupSummary?.roomSharing || 'quad',
          transportBDTOverride: plan?.budget?.transportBDT,
          accommodationBDTOverride: plan?.budget?.accommodationBDT,
          mealsBDTOverride: plan?.budget?.mealsBDT,
          activitiesBDTOverride: plan?.budget?.activitiesBDT,
        }).expenseItems;

  const isBookingGroup = bookingLoadingId === 'group-tour-package';

  const getProductIcon = (type: string) => {
    switch (type) {
      case 'FLIGHT':
        return <Plane className="w-4 h-4 text-brand-orange" />;
      case 'HOTEL':
        return <Building2 className="w-4 h-4 text-brand-teal" />;
      case 'BUS':
        return <Bus className="w-4 h-4 text-emerald-600" />;
      case 'TRAIN':
        return <Train className="w-4 h-4 text-amber-600" />;
      case 'LAUNCH':
        return <Ship className="w-4 h-4 text-blue-600" />;
      case 'PACKAGE':
      default:
        return <Palmtree className="w-4 h-4 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Unified Group Tour Package Card (Single Checkout + Expense Breakdown + Offline Cash) */}
      {plan && (
        <div className="bg-white rounded-2xl border-2 border-brand-navy/15 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#0B2545] to-[#134074] p-5 text-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                <Banknote className="w-3.5 h-3.5" />
                <span>
                  {isBn
                    ? 'অফলাইন ক্যাশ পেমেন্ট (০% অনলাইন ফি)'
                    : 'Offline Cash Payment Only • 0% Gateway Fee'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-orange bg-white/10 px-2.5 py-1 rounded-full">
                <Users className="w-3.5 h-3.5" />
                <span>{memberCount} {isBn ? 'জন সদস্য' : 'Members'}</span>
              </span>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-white">
                {isBn
                  ? `সম্পূর্ণ গ্রুপ ট্যুর প্যাকেজ — ${originCity} থেকে ${destCity}`
                  : `All-in-One Group Tour Package (${originCity} → ${destCity})`}
              </h3>
              <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  <strong>Boarding:</strong> {originTerminal}
                </span>
                <span>→</span>
                <span>
                  <strong>Arrival:</strong> {destinationTerminal}
                </span>
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-brand-orange" />
                <span>
                  {isBn
                    ? 'ট্যুর খরচের বিস্তারিত হিসাব (রুট ও সদস্য সংখ্যা অনুযায়ী)'
                    : 'Itemized Tour Expense Breakdown (Route & Headcount Scaled)'}
                </span>
              </h4>
              <span className="text-[11px] font-semibold text-slate-500">
                {plan.durationDays}D / {plan.durationNights}N
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70">
              {expenseItems.map((line) => (
                <div
                  key={line.id}
                  className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-1.5 sm:gap-4 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold text-brand-navy break-words">{line.title}</p>
                    <p className="text-[11px] text-slate-500 leading-relaxed break-words">
                      {line.description}
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0 flex sm:block items-baseline justify-between gap-2 pt-1 sm:pt-0">
                    <p className="font-extrabold text-slate-900">
                      ৳{line.amountBDT.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      ৳{line.perPersonBDT.toLocaleString()}/person
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {isBn
                      ? 'আলাদা করে বাস বা হোটেল বুক করার প্রয়োজন নেই — এক ক্লিকেই পুরো ট্যুর বুক করুন।'
                      : 'No need to book bus, hotel, or meals separately — one unified cash booking covers the entire group.'}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  {isBn
                    ? 'গ্রুপ ট্যুরের সম্পূর্ণ পেমেন্ট অফিসে বা যাত্রার পূর্বে নগদে (Offline Cash) পরিশোধযোগ্য।'
                    : 'Group Tour settlement is collected strictly offline in Cash at our counter or group coordinator office.'}
                </p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <div className="text-[11px] font-semibold text-emerald-800">
                  ৳{plan.budget.perPersonBDT.toLocaleString()} / person
                </div>
                <div className="text-xl font-black text-brand-navy">
                  ৳{plan.budget.totalBDT.toLocaleString()}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => (onBookGroupTour ? onBookGroupTour() : options[0] && onBookOption(options[0]))}
              disabled={isBookingGroup}
              className="w-full py-3.5 px-5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Banknote className="w-4 h-4" />
              <span>
                {isBookingGroup
                  ? isBn
                    ? 'গ্রুপ বুকিং তৈরি হচ্ছে...'
                    : 'Preparing Group Checkout...'
                  : isBn
                  ? `সম্পূর্ণ গ্রুপ ট্যুর বুক করুন (অফলাইন ক্যাশ • ৳${plan.budget.totalBDT.toLocaleString()})`
                  : `Book Complete Group Tour (Offline Cash • ৳${plan.budget.totalBDT.toLocaleString()})`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Reference Route Transport & Stay Breakdown (No forced manual separate booking) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-base text-brand-navy flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>
                {isBn
                  ? 'রুটের পরিবহন ও হোটেল রেফারেন্স'
                  : 'Matched Route Transport & Stay Inventory'}
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              {isBn
                ? `${originCity} থেকে ${destCity} রুটের জন্য নির্ধারিত বাস টার্মিনাল, ট্রেন ও হোটেল সমূহ।`
                : `Verified stands & stays matching ${originCity} → ${destCity} (already bundled above).`}
            </p>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {availableTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilterType(type)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                  filterType === type
                    ? 'bg-brand-navy text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {type === 'ALL' ? (isBn ? 'সব' : 'All') : type}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl space-y-2">
            <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
            <p>
              {isBn
                ? 'এই ক্যাটাগরিতে কোনো লাইভ অপশন পাওয়া যায়নি।'
                : 'No matching live options found for this filter.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((opt) => (
              <div
                key={opt.id}
                className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="p-1 rounded-md bg-slate-100">
                        {getProductIcon(opt.productType)}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 tracking-wider uppercase">
                        {opt.productType}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {opt.source}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-brand-navy leading-snug">{opt.title}</h4>
                    {opt.subtitle && (
                      <p className="text-xs text-slate-500 leading-relaxed">{opt.subtitle}</p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-black text-brand-navy">
                      ৳{opt.priceBDT.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {opt.productType === 'HOTEL'
                        ? isBn
                          ? 'প্রতি রাত'
                          : 'Per night'
                        : isBn
                        ? 'জনপ্রতি'
                        : 'Per person'}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {isBn ? 'আপডেট:' : 'Updated:'}{' '}
                      {new Date(opt.fetchedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {isBn ? 'গ্রুপ প্যাকেজে অন্তর্ভুক্ত' : 'Bundled in Group Tour'}
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveOptionsPanel;
