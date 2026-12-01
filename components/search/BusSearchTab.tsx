'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Bus, MapPin, Calendar, ArrowLeftRight, Search, Sparkles } from 'lucide-react';
import { useSearchStore } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';

const CITIES = [
  'Dhaka',
  "Cox's Bazar",
  'Chattogram',
  'Sylhet',
  'Sreemangal',
  'Khagrachhari (Sajek)',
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

const POPULAR_ROUTES = [
  { from: 'Dhaka', to: "Cox's Bazar" },
  { from: 'Dhaka', to: 'Chattogram' },
  { from: 'Dhaka', to: 'Sylhet' },
  { from: 'Dhaka', to: 'Khagrachhari (Sajek)' },
  { from: 'Dhaka', to: 'Rajshahi' },
  { from: 'Dhaka', to: 'Kuakata' },
];

export function BusSearchTab() {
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
      from: busLaunchSearch.fromCity,
      to: busLaunchSearch.toCity,
      date: busLaunchSearch.journeyDate,
    });
    router.push(`/bus?${query.toString()}`);
  };

  const handleSelectPopularRoute = (from: string, to: string) => {
    setBusLaunchSearch({ fromCity: from, toCity: to });
    const query = new URLSearchParams({
      from,
      to,
      date: busLaunchSearch.journeyDate,
    });
    router.push(`/bus?${query.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* From */}
        <div className="lg:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.from')} Terminal / City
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
            {t('search.to')} Destination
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

      {/* Popular Routes Quick Bar */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
        <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-brand-orange" />
          Popular:
        </span>
        {POPULAR_ROUTES.map((route) => (
          <button
            key={`${route.from}-${route.to}`}
            type="button"
            onClick={() => handleSelectPopularRoute(route.from, route.to)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-navy hover:text-white text-slate-700 text-[11px] font-semibold transition-all"
          >
            {route.from} &rarr; {route.to}
          </button>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all duration-200 active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>Find Bus Tickets</span>
        </button>
      </div>
    </form>
  );
}

export default BusSearchTab;
