'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Calendar, Users, Search, ChevronDown, Plus, Minus } from 'lucide-react';
import { useSearchStore } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';

const POPULAR_HOTEL_DESTINATIONS = [
  "Cox's Bazar",
  'Sreemangal',
  'Sylhet',
  'Sajek Valley',
  "Saint Martin's Island",
  'Kuakata',
  'Dhaka',
  'Chattogram',
  'Bandarban',
];

export function HotelSearchTab() {
  const router = useRouter();
  const { t } = useTranslation();
  const { hotelSearch, setHotelSearch } = useSearchStore();

  const [popoverOpen, setPopoverOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams({
      destination: hotelSearch.destination,
      checkIn: hotelSearch.checkIn,
      checkOut: hotelSearch.checkOut,
      rooms: hotelSearch.rooms.toString(),
      guests: hotelSearch.guests.toString(),
    });
    router.push(`/hotels?${query.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        {/* Destination with quick suggestions */}
        <div className="sm:col-span-2 lg:col-span-5 relative">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.destination')}
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={hotelSearch.destination}
              onChange={(e) => setHotelSearch({ destination: e.target.value })}
              placeholder="e.g. Cox's Bazar, Sylhet, Sajek"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
          </div>
          {/* Quick city pills */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {POPULAR_HOTEL_DESTINATIONS.slice(0, 5).map((dest) => (
              <button
                key={dest}
                type="button"
                onClick={() => setHotelSearch({ destination: dest })}
                className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors ${
                  hotelSearch.destination === dest
                    ? 'bg-brand-navy text-white border-brand-navy'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-brand-orange'
                }`}
              >
                {dest}
              </button>
            ))}
          </div>
        </div>

        {/* Check-In */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.checkIn')}
          </label>
          <div className="relative">
            <input
              type="date"
              required
              suppressHydrationWarning
              value={hotelSearch.checkIn}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setHotelSearch({ checkIn: e.target.value })}
              className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
          </div>
        </div>

        {/* Check-Out */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.checkOut')}
          </label>
          <div className="relative">
            <input
              type="date"
              required
              suppressHydrationWarning
              value={hotelSearch.checkOut}
              min={hotelSearch.checkIn}
              onChange={(e) => setHotelSearch({ checkOut: e.target.value })}
              className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
          </div>
        </div>

        {/* Guests and Rooms */}
        <div className="sm:col-span-2 lg:col-span-3 relative">
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.guestsRooms')}
          </label>
          <button
            type="button"
            onClick={() => setPopoverOpen(!popoverOpen)}
            className="w-full text-left px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white flex items-center justify-between"
          >
            <div>
              <span className="font-bold text-slate-900 text-sm block">
                {hotelSearch.guests} Guests &bull; {hotelSearch.rooms} Room{hotelSearch.rooms > 1 ? 's' : ''}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {popoverOpen && (
            <div
              className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-2 w-full sm:w-64 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-40 animate-in fade-in zoom-in-95"
              onMouseLeave={() => setPopoverOpen(false)}
            >
              <div className="space-y-4">
                {/* Rooms */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">Rooms</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={hotelSearch.rooms <= 1}
                      onClick={() => setHotelSearch({ rooms: hotelSearch.rooms - 1 })}
                      className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center font-bold text-sm">{hotelSearch.rooms}</span>
                    <button
                      type="button"
                      disabled={hotelSearch.rooms >= 8}
                      onClick={() => setHotelSearch({ rooms: hotelSearch.rooms + 1 })}
                      className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Guests */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">Guests</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={hotelSearch.guests <= 1}
                      onClick={() => setHotelSearch({ guests: hotelSearch.guests - 1 })}
                      className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center font-bold text-sm">{hotelSearch.guests}</span>
                    <button
                      type="button"
                      disabled={hotelSearch.guests >= 16}
                      onClick={() => setHotelSearch({ guests: hotelSearch.guests + 1 })}
                      className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPopoverOpen(false)}
                  className="w-full py-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-xl text-xs font-bold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all duration-200 active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>{t('search.searchHotels')}</span>
        </button>
      </div>
    </form>
  );
}

export default HotelSearchTab;
