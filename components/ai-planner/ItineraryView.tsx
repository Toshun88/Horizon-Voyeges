'use client';

import React from 'react';
import { TripPlan, DayPlan, Activity } from '@/lib/ai-planner/schemas';
import {
  Calendar,
  Clock,
  MapPin,
  Utensils,
  Car,
  Compass,
  ArrowUpDown,
  Trash2,
  Printer,
  Share2,
  Bookmark,
  ShieldCheck,
  AlertTriangle,
  Info,
  ChevronRight,
  Sun,
  Moon,
  CloudSun,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface ItineraryViewProps {
  plan: TripPlan;
  onSwapDays?: (dayA: number, dayB: number) => void;
  onRemoveActivity?: (dayNumber: number, activityId: string) => void;
  onExportPdf: () => void;
  onShareTrip: () => void;
  onSaveTrip: () => void;
  isSaving?: boolean;
}

export function ItineraryView({
  plan,
  onSwapDays,
  onRemoveActivity,
  onExportPdf,
  onShareTrip,
  onSaveTrip,
  isSaving,
}: ItineraryViewProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const getTimeSlotIcon = (slot: string) => {
    switch (slot) {
      case 'morning':
        return <Sun className="w-3.5 h-3.5 text-amber-500" />;
      case 'afternoon':
        return <CloudSun className="w-3.5 h-3.5 text-orange-500" />;
      case 'evening':
        return <Compass className="w-3.5 h-3.5 text-indigo-500" />;
      case 'night':
      default:
        return <Moon className="w-3.5 h-3.5 text-blue-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-600 mb-1">
            <span>Version {plan.versionNumber}</span>
            <span>&bull;</span>
            <span>{plan.durationDays} Days / {plan.durationNights} Nights</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-brand-navy leading-tight">{plan.title}</h2>
          <p className="text-xs sm:text-sm text-slate-500">{plan.destinationSummary}</p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0 flex-wrap">
          <button
            onClick={onSaveTrip}
            disabled={isSaving}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50 min-h-[38px]"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isSaving ? (isBn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (isBn ? 'ট্রিপ সেভ করুন' : 'Save Trip')}</span>
          </button>

          <button
            onClick={onShareTrip}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-brand-navy text-slate-700 text-xs font-bold transition-all bg-white cursor-pointer min-h-[38px]"
            title="Share Private Link"
          >
            <Share2 className="w-3.5 h-3.5 text-brand-teal" />
            <span className="hidden sm:inline">{isBn ? 'শেয়ার' : 'Share'}</span>
          </button>

          <button
            onClick={onExportPdf}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-brand-navy text-slate-700 text-xs font-bold transition-all bg-white cursor-pointer min-h-[38px]"
            title="Export Clean Printable PDF"
          >
            <Printer className="w-3.5 h-3.5 text-brand-orange" />
            <span className="hidden sm:inline">{isBn ? 'প্রিন্ট / PDF' : 'PDF'}</span>
          </button>
        </div>
      </div>

      {/* Honest AI Disclaimer Banner */}
      <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed font-medium">
          <strong>{isBn ? 'গুরুত্বপূর্ণ বিজ্ঞপ্তি:' : 'Grounded Assurance:'}</strong> {plan.honestDisclaimer}
        </p>
      </div>

      {/* Day by Day Cards */}
      <div className="space-y-4">
        {plan.days.map((day, idx) => (
          <div
            key={day.dayNumber}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
          >
            {/* Day Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-brand-navy text-white text-xs font-black flex items-center justify-center shrink-0">
                  {day.dayNumber}
                </span>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-brand-navy">
                    {day.theme}
                  </h3>
                  {day.date && (
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{day.date}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  Est. ৳{day.dayBudgetBDT.toLocaleString()}
                </span>
                {idx > 0 && onSwapDays && (
                  <button
                    onClick={() => onSwapDays(idx + 1, idx)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 cursor-pointer"
                    title={`Swap with Day ${idx}`}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{day.summary}</p>

            {/* Activities Timeline */}
            <div className="space-y-2.5 pl-2 border-l-2 border-slate-100 ml-3">
              {day.activities.map((act) => (
                <div
                  key={act.id}
                  className="relative pl-5 py-2 group rounded-xl hover:bg-slate-50/80 transition-colors pr-3"
                >
                  {/* Timeline bullet */}
                  <span className="absolute -left-[9px] top-3.5 w-4 h-4 rounded-full bg-white border-2 border-brand-navy flex items-center justify-center text-[8px]">
                    &bull;
                  </span>

                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md">
                          {getTimeSlotIcon(act.timeSlot)}
                          <span>{act.timeSlot}</span>
                        </span>
                        <span className="text-xs text-slate-400">&bull;</span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{act.durationMinutes} mins</span>
                        </span>
                      </div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">{act.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{act.description}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-500" />
                          <span>{act.location}</span>
                        </span>
                        {act.accessibilityNotes && (
                          <span className="text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                            ♿ {act.accessibilityNotes}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span className="text-xs font-bold text-brand-navy block">
                        ৳{act.approxCostBDT.toLocaleString()}
                      </span>
                      {onRemoveActivity && (
                        <button
                          onClick={() => onRemoveActivity(day.dayNumber, act.id)}
                          className="text-[10px] text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 cursor-pointer"
                          title="Remove activity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Travel Legs if present */}
            {day.travelLegs && day.travelLegs.length > 0 && (
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {isBn ? 'পরিবহন ও যাতায়াত' : 'Transit Leg'}
                </span>
                {day.travelLegs.map((leg) => (
                  <div key={leg.id} className="flex items-center justify-between text-slate-700">
                    <span className="flex items-center gap-2">
                      <Car className="w-3.5 h-3.5 text-brand-orange" />
                      <span>{leg.from} ➔ {leg.to} ({leg.mode})</span>
                      {leg.operatorSuggestion && (
                        <span className="text-[11px] text-slate-400">&bull; {leg.operatorSuggestion}</span>
                      )}
                    </span>
                    <strong className="text-brand-navy">৳{leg.approxCostBDT.toLocaleString()}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Practical Information Block */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h3 className="font-extrabold text-base text-brand-navy flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-teal" />
            <span>{isBn ? 'প্রামাণ্য ভ্রমণ নির্দেশিকা ও ভিসা তথ্য' : 'Verified Destination & Visa Information'}</span>
          </h3>
          <p className="text-xs text-slate-500">
            Source: {plan.practicalInfo.officialSourceCitation}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <span className="font-bold text-slate-900 block">🌤️ Weather & Best Season</span>
            <p className="text-slate-600 leading-relaxed">{plan.practicalInfo.weatherSummary}</p>
            <span className="text-[11px] text-slate-500 font-medium block">
              Peak Travel Window: {plan.practicalInfo.bestTimeToVisit}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <span className="font-bold text-slate-900 block">🚗 Local Commute & Rickshaws</span>
            <p className="text-slate-600 leading-relaxed">{plan.practicalInfo.localTransportTips}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <span className="font-bold text-slate-900 block">🛂 Visa & BD Document Checklist</span>
            <p className="text-slate-600 leading-relaxed">
              <strong>{plan.practicalInfo.visaAndDocuments.visaType}:</strong>{' '}
              {plan.practicalInfo.visaAndDocuments.documentChecklist.join(', ')}.
            </p>
            <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200/60">
              {plan.practicalInfo.visaAndDocuments.officialDisclaimer}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <span className="font-bold text-slate-900 block">💳 Currency & Plugs</span>
            <p className="text-slate-600 leading-relaxed">
              Currency: {plan.practicalInfo.currencyAndPlug.localCurrency} ({plan.practicalInfo.currencyAndPlug.approxExchangeRate}) &bull;{' '}
              {plan.practicalInfo.currencyAndPlug.cardAcceptance}
            </p>
            <p className="text-slate-500 text-[11px]">Plugs: {plan.practicalInfo.currencyAndPlug.powerPlugType}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ItineraryView;
