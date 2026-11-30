'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, Sparkles, MapPin, DollarSign, Calendar, ShieldCheck, ArrowRight } from 'lucide-react';
import { DestinationSuggestion } from '@/lib/ai-planner/schemas';
import { useTranslation } from '@/lib/translations';

interface DestinationSuggestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDestination: (name: string) => void;
}

export function DestinationSuggestionsModal({
  isOpen,
  onClose,
  onSelectDestination,
}: DestinationSuggestionsModalProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [suggestions, setSuggestions] = useState<DestinationSuggestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    fetch('/api/planner/destinations/suggest')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.suggestions) {
          setSuggestions(data.suggestions);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-orange" />
            <h3 className="font-extrabold text-lg text-brand-navy">
              {isBn ? 'সেরা র‍্যাগ ও গ্রুপ ট্যুর গন্তব্য' : 'Top Group & University Rag Tour Destinations'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <div className="py-16 text-center text-xs text-slate-500 animate-pulse">
              Finding best group & campus tour destinations...
            </div>
          ) : (
            suggestions.map((dest) => (
              <div
                key={dest.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-brand-navy/30 hover:shadow-sm transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-brand-navy flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                      <span>{dest.name}</span>
                    </span>
                    <span className="text-xs text-slate-400">&bull; {dest.country}</span>
                    <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                      {dest.matchScore}% Match
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{dest.reasonForSuggestion}</p>
                  <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center gap-1 text-brand-navy font-bold">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Est. ৳{dest.estimatedCostPerPersonBDT.toLocaleString()} / person</span>
                    </span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-amber-500" />
                      <span>Best: {dest.bestMonth}</span>
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    onSelectDestination(dest.name);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0"
                >
                  <span>Select</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default DestinationSuggestionsModal;
