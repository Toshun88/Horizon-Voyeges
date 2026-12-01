'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Ship, MapPin, Calendar, ArrowLeftRight, Search, Anchor, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { getTodayDateString } from '@/lib/utils';

const RIVER_PORTS = [
  'Dhaka (Sadarghat)',
  'Barishal',
  'Bhola (Elisha / Ilisha)',
  'Patuakhali',
  'Chandpur',
  'Hatiya',
  'Khulna',
];

const POPULAR_RIVER_ROUTES = [
  { from: 'Dhaka (Sadarghat)', to: 'Barishal' },
  { from: 'Dhaka (Sadarghat)', to: 'Bhola (Elisha / Ilisha)' },
  { from: 'Dhaka (Sadarghat)', to: 'Patuakhali' },
  { from: 'Dhaka (Sadarghat)', to: 'Chandpur' },
];

export function LaunchSearchTab() {
  const router = useRouter();
  const { t } = useTranslation();

  const [fromPort, setFromPort] = useState('Dhaka (Sadarghat)');
  const [toPort, setToPort] = useState('Barishal');
  const [journeyDate, setJourneyDate] = useState(() => getTodayDateString(0));
  const [cabinClass, setCabinClass] = useState('ALL');

  const handleSwap = () => {
    setFromPort(toPort);
    setToPort(fromPort);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams({
      from: fromPort,
      to: toPort,
      date: journeyDate,
      cabinClass,
    });
    router.push(`/launch?${query.toString()}`);
  };

  const handleSelectRoute = (from: string, to: string) => {
    setFromPort(from);
    setToPort(to);
    const query = new URLSearchParams({
      from,
      to,
      date: journeyDate,
    });
    router.push(`/launch?${query.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      {/* Notice Banner */}
      <div className="bg-teal-50 border border-teal-200 rounded-xl px-4 py-2 flex items-center justify-between text-xs text-brand-teal">
        <div className="flex items-center gap-2">
          <Anchor className="w-4 h-4 text-brand-teal shrink-0" />
          <span>
            <strong>Official BIWTA Sadarghat Terminal:</strong> Overnight luxury vessel departures with VIP and family suites.
          </span>
        </div>
        <span className="hidden sm:inline-block font-bold text-[10px] bg-teal-100 px-2 py-0.5 rounded-full">
          River Port Signal: CLEAR
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* From Port */}
        <div className="lg:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            Departure River Port / Ghat
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={fromPort}
              onChange={(e) => setFromPort(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              {RIVER_PORTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile & Tablet Swap */}
        <div className="flex lg:hidden sm:col-span-2 justify-center -my-1.5 z-10 relative">
          <button
            type="button"
            onClick={handleSwap}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-brand-teal text-slate-600 hover:text-brand-teal shadow-md flex items-center justify-center transition-all hover:rotate-180 active:scale-95"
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
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-brand-teal text-slate-600 hover:text-brand-teal shadow-sm flex items-center justify-center transition-all hover:rotate-180"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* To Port */}
        <div className="lg:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            Destination River Port / Ghat
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={toPort}
              onChange={(e) => setToPort(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              {RIVER_PORTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date */}
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            Voyage Date
          </label>
          <div className="relative">
            <input
              type="date"
              required
              suppressHydrationWarning
              value={journeyDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setJourneyDate(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>
        </div>
      </div>

      {/* Popular River Routes Quick Bar */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
        <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
          <Ship className="w-3.5 h-3.5 text-brand-teal" />
          Popular River Voyages:
        </span>
        {POPULAR_RIVER_ROUTES.map((route) => (
          <button
            key={`${route.from}-${route.to}`}
            type="button"
            onClick={() => handleSelectRoute(route.from, route.to)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-navy hover:text-white text-slate-700 text-[11px] font-semibold transition-all"
          >
            {route.from.replace(' (Sadarghat)', '')} &rarr; {route.to.replace(' (Elisha / Ilisha)', '')}
          </button>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-teal hover:bg-teal-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-teal-700/25 transition-all duration-200 active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>Find Launch Cabins</span>
        </button>
      </div>
    </form>
  );
}

export default LaunchSearchTab;
