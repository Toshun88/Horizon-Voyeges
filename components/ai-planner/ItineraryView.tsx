'use client';

import React from 'react';
import { TripPlan } from '@/lib/ai-planner/schemas';
import {
  Calendar,
  Clock,
  MapPin,
  Car,
  Compass,
  ArrowUpDown,
  Trash2,
  ShieldCheck,
  Info,
  Sun,
  Moon,
  CloudSun,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface ItineraryViewProps {
  plan: TripPlan;
  onSwapDays?: (dayA: number, dayB: number) => void;
  onRemoveActivity?: (dayNumber: number, activityId: string) => void;
  onQuickRefine?: (instruction: string) => void;
  isRefining?: boolean;
  showPracticalInfo?: boolean;
}

export function PracticalInfoPanel({ plan }: { plan: TripPlan }) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="pb-3 border-b border-slate-100">
        <h3 className="font-extrabold text-base text-brand-navy flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand-teal" />
          <span>{isBn ? 'ভ্রমণ টিপস, আবহাওয়া ও ভিসা তথ্য' : 'Travel Tips, Weather & Visa Checklist'}</span>
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          {isBn ? 'উৎস:' : 'Source:'} {plan.practicalInfo.officialSourceCitation}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
          <span className="font-bold text-slate-900 block">
            🌤️ {isBn ? 'আবহাওয়া ও সেরা সময়' : 'Weather & Best Time'}
          </span>
          <p className="text-slate-600 leading-relaxed">{plan.practicalInfo.weatherSummary}</p>
          <span className="text-[11px] text-slate-500 font-semibold block">
            {isBn ? 'সেরা সময়:' : 'Best season:'} {plan.practicalInfo.bestTimeToVisit}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
          <span className="font-bold text-slate-900 block">
            🚗 {isBn ? 'স্থানীয় যাতায়াত' : 'Getting Around Locally'}
          </span>
          <p className="text-slate-600 leading-relaxed">{plan.practicalInfo.localTransportTips}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
          <span className="font-bold text-slate-900 block">
            🛂 {isBn ? 'ভিসা ও কাগজপত্র (বাংলাদেশী পাসপোর্ট)' : 'Visa & Documents (BD Passport)'}
          </span>
          <p className="text-slate-700 font-semibold">{plan.practicalInfo.visaAndDocuments.visaType}</p>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
            {plan.practicalInfo.visaAndDocuments.documentChecklist.map((doc, idx) => (
              <li key={idx}>{doc}</li>
            ))}
          </ul>
          <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200/60">
            {plan.practicalInfo.visaAndDocuments.officialDisclaimer}
          </p>
          {plan.practicalInfo.visaAndDocuments.officialPortalUrl && (
            <a
              href={plan.practicalInfo.visaAndDocuments.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-navy hover:text-brand-orange"
            >
              <span>Official portal</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
          <span className="font-bold text-slate-900 block">
            💳 {isBn ? 'মুদ্রা, কার্ড ও নিরাপত্তা' : 'Money, Plugs & Safety'}
          </span>
          <p className="text-slate-600 leading-relaxed">
            <strong>{plan.practicalInfo.currencyAndPlug.localCurrency}</strong> (
            {plan.practicalInfo.currencyAndPlug.approxExchangeRate}) •{' '}
            {plan.practicalInfo.currencyAndPlug.cardAcceptance}
          </p>
          <p className="text-slate-500 text-[11px]">
            Plugs: {plan.practicalInfo.currencyAndPlug.powerPlugType}
          </p>
          <p className="text-slate-600 text-[11px] pt-1 border-t border-slate-200/70">
            🛡️ {plan.practicalInfo.safetyNotes}
          </p>
        </div>
      </div>

      {plan.alternativeSuggestions && plan.alternativeSuggestions.length > 0 && (
        <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 space-y-1.5 text-xs">
          <span className="font-bold text-brand-navy block">
            💡 {isBn ? 'অতিরিক্ত পরামর্শ' : 'Bonus Local Tips'}
          </span>
          <ul className="list-disc pl-4 space-y-1 text-slate-700">
            {plan.alternativeSuggestions.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ItineraryView({
  plan,
  onSwapDays,
  onRemoveActivity,
  onQuickRefine,
  isRefining,
  showPracticalInfo = false,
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
    <div className="space-y-4">
      {/* One-Click Quick Adjustments Bar */}
      {onQuickRefine && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-brand-navy">
            <Sparkles className="w-3.5 h-3.5 text-brand-orange" />
            <span>{isBn ? 'এক ক্লিকে প্ল্যান কাস্টমাইজ করুন:' : 'Quick 1-Click Adjustments:'}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: isBn ? '💰 খরচ কমান' : '💰 Make it cheaper', cmd: 'Make it cheaper' },
              { label: isBn ? '➕ ১ দিন বাড়ান' : '➕ Add 1 day', cmd: 'Add a day to my trip' },
              ...(plan.days.length >= 3
                ? [{ label: isBn ? '🔄 দিন ২ ও ৩ বদলান' : '🔄 Swap Day 2 & 3', cmd: 'Swap day 2 and 3' }]
                : []),
              { label: isBn ? '🏖️ রিল্যাক্স সময় যোগ' : '🏖️ More relaxation', cmd: 'Add a relaxing break' },
              { label: isBn ? '♿ কম হাঁটা' : '♿ Less walking', cmd: 'Less walking and senior accessible' },
            ].map((btn) => (
              <button
                key={btn.cmd}
                type="button"
                disabled={isRefining}
                onClick={() => onQuickRefine(btn.cmd)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-brand-orange text-xs font-semibold text-slate-700 hover:text-brand-navy transition-all cursor-pointer disabled:opacity-50"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Honest AI Disclaimer */}
      <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>{isBn ? 'নোট:' : 'Note:'}</strong> {plan.honestDisclaimer}
        </p>
      </div>

      {/* Day by Day Cards */}
      <div className="space-y-4">
        {plan.days.map((day, idx) => (
          <div
            key={`${day.dayNumber}-${day.theme}`}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4"
          >
            {/* Day Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-brand-navy text-white text-xs font-black flex items-center justify-center shrink-0">
                  D{day.dayNumber}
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
                    type="button"
                    onClick={() => onSwapDays(idx, idx + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-brand-navy hover:bg-slate-50 text-[11px] font-semibold text-slate-600 cursor-pointer"
                    title={`Swap Day ${idx + 1} with Day ${idx}`}
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    <span>Swap with D{idx}</span>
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
                  className="relative pl-5 py-2 rounded-xl hover:bg-slate-50/80 transition-colors pr-2"
                >
                  <span className="absolute -left-[9px] top-3.5 w-4 h-4 rounded-full bg-white border-2 border-brand-navy flex items-center justify-center text-[8px]">
                    &bull;
                  </span>

                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md">
                          {getTimeSlotIcon(act.timeSlot)}
                          <span>{act.timeSlot}</span>
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{act.durationMinutes} min</span>
                        </span>
                      </div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">{act.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{act.description}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-0.5 flex-wrap">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-500" />
                          <span>{act.location}</span>
                        </span>
                        {act.accessibilityNotes && (
                          <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                            ♿ {act.accessibilityNotes}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                      <span className="text-xs font-bold text-brand-navy">
                        {act.approxCostBDT > 0 ? `৳${act.approxCostBDT.toLocaleString()}` : 'Free'}
                      </span>
                      {onRemoveActivity && day.activities.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveActivity(day.dayNumber, act.id)}
                          className="text-[10px] text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove this activity"
                          aria-label={`Remove ${act.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Travel Legs */}
            {day.travelLegs && day.travelLegs.length > 0 && (
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {isBn ? 'যাতায়াত' : 'Main Travel Leg'}
                </span>
                {day.travelLegs.map((leg) => (
                  <div key={leg.id} className="flex items-center justify-between text-slate-700 gap-2">
                    <span className="flex items-center gap-2 flex-wrap">
                      <Car className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                      <span>
                        {leg.from} → {leg.to} ({leg.mode})
                      </span>
                      {leg.operatorSuggestion && (
                        <span className="text-[11px] text-slate-400">• {leg.operatorSuggestion}</span>
                      )}
                    </span>
                    <strong className="text-brand-navy shrink-0">
                      ৳{leg.approxCostBDT.toLocaleString()}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {showPracticalInfo && <PracticalInfoPanel plan={plan} />}
    </div>
  );
}

export default ItineraryView;
