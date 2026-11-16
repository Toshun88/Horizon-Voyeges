'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Train, MapPin, Calendar, ArrowLeftRight, Search, Clock, ShieldCheck, Info } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

const MAJOR_STATIONS = [
  { code: 'DA', name: 'Dhaka (Kamalapur)', nameBn: 'ঢাকা (কমলাপুর)' },
  { code: 'AP', name: 'Dhaka Airport', nameBn: 'ঢাকা বিমানবন্দর' },
  { code: 'CA', name: 'Chattogram', nameBn: 'চট্টগ্রাম' },
  { code: 'CXB', name: "Cox's Bazar Iconic", nameBn: 'কক্সবাজার আইকনিক' },
  { code: 'SY', name: 'Sylhet', nameBn: 'সিলেট' },
  { code: 'SRE', name: 'Sreemangal', nameBn: 'শ্রীমঙ্গল' },
  { code: 'RJH', name: 'Rajshahi', nameBn: 'রাজশাহী' },
  { code: 'KHL', name: 'Khulna', nameBn: 'খুলনা' },
  { code: 'BNP', name: 'Benapole', nameBn: 'বেনাপোল' },
  { code: 'BOG', name: 'Bogura', nameBn: 'বগুড়া' },
  { code: 'RPR', name: 'Rangpur', nameBn: 'রংপুর' },
];

const POPULAR_TRAIN_ROUTES = [
  { from: 'Dhaka (Kamalapur)', to: "Cox's Bazar Iconic" },
  { from: 'Dhaka (Kamalapur)', to: 'Chattogram' },
  { from: 'Dhaka (Kamalapur)', to: 'Sylhet' },
  { from: 'Dhaka (Kamalapur)', to: 'Rajshahi' },
  { from: 'Dhaka (Kamalapur)', to: 'Khulna' },
];

export function TrainSearchTab() {
  const router = useRouter();
  const { t, locale } = useTranslation();

  const [fromStation, setFromStation] = useState('Dhaka (Kamalapur)');
  const [toStation, setToStation] = useState('Chattogram');
  const [journeyDate, setJourneyDate] = useState('2026-11-20');
  const [seatClass, setSeatClass] = useState('ALL');

  const handleSwap = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams({
      from: fromStation,
      to: toStation,
      date: journeyDate,
      class: seatClass,
    });
    router.push(`/train?${query.toString()}`);
  };

  const handleSelectRoute = (from: string, to: string) => {
    setFromStation(from);
    setToStation(to);
    const query = new URLSearchParams({
      from,
      to,
      date: journeyDate,
    });
    router.push(`/train?${query.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      {/* Official Guidelines Alert */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 flex items-start justify-between text-[11px] sm:text-xs text-amber-900 gap-2 sm:gap-3">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Official Bangladesh Railway Timetable & Booking:</strong> Tickets open 10 days in advance (8:00 AM BST). Max 4 tickets per registered NID.
          </div>
        </div>
        <span className="hidden md:inline-block whitespace-nowrap text-[10px] font-bold bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded-full">
          Govt Authorized E-Ticketing
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* From Station */}
        <div className="md:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            From Station (স্টেশন)
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={fromStation}
              onChange={(e) => setFromStation(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              {MAJOR_STATIONS.map((s) => (
                <option key={s.code} value={s.name}>
                  {locale === 'bn' ? s.nameBn : s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Swap */}
        <div className="flex md:hidden justify-center -my-2 z-10 relative">
          <button
            type="button"
            onClick={handleSwap}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-brand-orange text-slate-600 hover:text-brand-orange shadow-md flex items-center justify-center transition-all hover:rotate-180 active:scale-95"
            aria-label="Swap stations"
          >
            <ArrowLeftRight className="w-4 h-4 rotate-90" />
          </button>
        </div>

        {/* Desktop Swap */}
        <div className="hidden md:flex md:col-span-1 justify-center pt-5">
          <button
            type="button"
            onClick={handleSwap}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-brand-orange text-slate-600 hover:text-brand-orange shadow-sm flex items-center justify-center transition-all hover:rotate-180"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* To Station */}
        <div className="md:col-span-4">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            To Station (গন্তব্য)
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={toStation}
              onChange={(e) => setToStation(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              {MAJOR_STATIONS.map((s) => (
                <option key={s.code} value={s.name}>
                  {locale === 'bn' ? s.nameBn : s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date */}
        <div className="md:col-span-3">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            Journey Date (ভ্রমণের তারিখ)
          </label>
          <div className="relative">
            <input
              type="date"
              required
              value={journeyDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setJourneyDate(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
          </div>
        </div>
      </div>

      {/* Popular Train Routes */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
        <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
          <Train className="w-3.5 h-3.5 text-brand-orange" />
          Popular Intercity Routes:
        </span>
        {POPULAR_TRAIN_ROUTES.map((route) => (
          <button
            key={`${route.from}-${route.to}`}
            type="button"
            onClick={() => handleSelectRoute(route.from, route.to)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-navy hover:text-white text-slate-700 text-[11px] font-semibold transition-all"
          >
            {route.from.replace(' (Kamalapur)', '')} &rarr; {route.to.replace(' Iconic', '')}
          </button>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-brand-navy/25 transition-all duration-200 active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>Search Trains & Timetable</span>
        </button>
      </div>
    </form>
  );
}

export default TrainSearchTab;
