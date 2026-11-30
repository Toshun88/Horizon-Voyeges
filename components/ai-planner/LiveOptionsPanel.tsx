'use client';

import React, { useState } from 'react';
import { RealOption } from '@/lib/ai-planner/schemas';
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
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface LiveOptionsPanelProps {
  options: RealOption[];
  tripId: string;
  onBookOption: (option: RealOption) => void;
  bookingLoadingId?: string | null;
}

export function LiveOptionsPanel({
  options,
  onBookOption,
  bookingLoadingId,
}: LiveOptionsPanelProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const [filterType, setFilterType] = useState<string>('ALL');

  const availableTypes = ['ALL', ...Array.from(new Set(options.map((o) => o.productType)))];
  const filtered =
    filterType === 'ALL' ? options : options.filter((o) => o.productType === filterType);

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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-extrabold text-base text-brand-navy flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>
              {isBn ? 'সরাসরি বুকিং যোগ্য ফ্লাইট ও হোটেল' : 'Available Flights, Hotels & Transport'}
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            {isBn
              ? 'পছন্দের অপশনে "বুক করুন" ক্লিক করে সরাসরি চেকআউটে যান।'
              : 'Click "Book Now" on any option below to go straight to checkout with autofill.'}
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
          {filtered.map((opt) => {
            const isBooking = bookingLoadingId === opt.id;
            return (
              <div
                key={opt.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-brand-navy/30 transition-all bg-white hover:shadow-xs space-y-3"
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
                    <div className="text-base sm:text-lg font-black text-brand-navy">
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

                  <button
                    type="button"
                    onClick={() => onBookOption(opt)}
                    disabled={isBooking || !opt.isAvailable}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {isBooking
                        ? isBn
                          ? 'চেকআউট খুলছে...'
                          : 'Opening Checkout...'
                        : isBn
                        ? 'বুক করুন'
                        : 'Book Now'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LiveOptionsPanel;
