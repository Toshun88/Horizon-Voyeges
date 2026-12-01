'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Bus, MapPin, Calendar, ArrowLeftRight, Search } from 'lucide-react';
import { useSearchStore } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';

const CITIES = [
  'Dhaka',
  "Cox's Bazar",
  'Chattogram',
  'Sylhet',
  'Sreemangal',
  'Khagrachhari',
  'Bandarban',
  'Rangamati',
  'Kuakata',
  'Barishal',
  'Rajshahi',
  'Bogura',
  'Rangpur',
  'Khulna',
  'Benapole',
];

export function BusLaunchSearchTab() {
  const router = useRouter();
  const { t } = useTranslation();
  const { busLaunchSearch, setBusLaunchSearch } = useSearchStore();

  const handleSwap = () => {
    setBusLaunchSearch({
      fromCity: busLaunchSearch.toCity,
      toCity: busLaunchSearch.fromCity,
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams({
      type: busLaunchSearch.vehicleType,
      from: busLaunchSearch.fromCity,
      to: busLaunchSearch.toCity,
      date: busLaunchSearch.journeyDate,
    });
    router.push(`/bus-launch?${query.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      {/* Vehicle Type Toggle */}
      <div className="flex items-center gap-6 mb-4">
        {(['bus', 'launch'] as const).map((type) => (
          <label
            key={type}
            className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-semibold text-slate-700 hover:text-brand-navy"
          >
            <input
              type="radio"
              name="vehicleType"
              value={type}
              checked={busLaunchSearch.vehicleType === type}
              onChange={() => setBusLaunchSearch({ vehicleType: type })}
              className="w-4 h-4 text-brand-orange border-slate-300 focus:ring-brand-orange"
            />
            <span>{type === 'bus' ? 'AC & Non-AC Bus' : 'Luxury Launch / Water Vessel'}</span>
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* From */}
        <div className="lg:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.from')}
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={busLaunchSearch.fromCity}
              onChange={(e) => setBusLaunchSearch({ fromCity: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile & Tablet Swap Button */}
        <div className="flex lg:hidden sm:col-span-2 justify-center -my-1.5 z-10 relative">
          <button
            type="button"
            onClick={handleSwap}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-brand-orange text-slate-600 hover:text-brand-orange shadow-md flex items-center justify-center transition-all hover:rotate-180 active:scale-95"
            aria-label="Swap departure and destination"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 rotate-90" />
          </button>
        </div>

        {/* Desktop Swap */}
        <div className="hidden lg:flex lg:col-span-1 justify-center pt-5">
          <button
            type="button"
            onClick={handleSwap}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-brand-orange text-slate-600 hover:text-brand-orange shadow-sm flex items-center justify-center transition-all hover:rotate-180"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* To */}
        <div className="lg:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.to')}
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={busLaunchSearch.toCity}
              onChange={(e) => setBusLaunchSearch({ toCity: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date */}
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.journeyDate')}
          </label>
          <div className="relative">
            <input
              type="date"
              required
              suppressHydrationWarning
              value={busLaunchSearch.journeyDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setBusLaunchSearch({ journeyDate: e.target.value })}
              className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all duration-200 active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>{t('search.findTrips')}</span>
        </button>
      </div>
    </form>
  );
}

export default BusLaunchSearchTab;
