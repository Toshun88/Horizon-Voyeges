'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Palmtree, Calendar, DollarSign, Search } from 'lucide-react';
import { useSearchStore } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';

export function HolidaySearchTab() {
  const router = useRouter();
  const { t } = useTranslation();
  const { holidaySearch, setHolidaySearch } = useSearchStore();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (holidaySearch.destination) query.set('destination', holidaySearch.destination);
    if (holidaySearch.month) query.set('month', holidaySearch.month);
    if (holidaySearch.budgetRange && holidaySearch.budgetRange !== 'all') {
      query.set('budget', holidaySearch.budgetRange);
    }
    router.push(`/holidays?${query.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Destination */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            Destination / Theme
          </label>
          <div className="relative">
            <Palmtree className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={holidaySearch.destination}
              onChange={(e) => setHolidaySearch({ destination: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              <option value="">All Destinations (Domestic & Global)</option>
              <option value="Cox's Bazar">Cox's Bazar Beach</option>
              <option value="Sajek Valley">Sajek Valley Cloud Tour</option>
              <option value="Sylhet">Sylhet & Sreemangal Tea Estates</option>
              <option value="Sundarbans">Sundarbans Tiger Cruise</option>
              <option value="Saint Martin">Saint Martin's Island</option>
              <option value="Makkah & Madinah">Umrah &amp; Hajj Packages</option>
              <option value="Bangkok & Pattaya">Thailand (Bangkok &amp; Pattaya)</option>
              <option value="Dubai">Dubai &amp; Desert Safari</option>
              <option value="Singapore & Malaysia">Singapore &amp; Malaysia</option>
              <option value="Nepal">Nepal (Kathmandu &amp; Pokhara)</option>
            </select>
          </div>
        </div>

        {/* Travel Month */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.selectMonth')}
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={holidaySearch.month}
              onChange={(e) => setHolidaySearch({ month: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              <option value="November 2026">November 2026</option>
              <option value="December 2026">December 2026 (Winter Holidays)</option>
              <option value="January 2027">January 2027</option>
              <option value="February 2027">February 2027</option>
              <option value="Eid Vacation">Eid-ul-Fitr / Eid-ul-Adha Holidays</option>
            </select>
          </div>
        </div>

        {/* Budget */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.budgetRange')}
          </label>
          <div className="relative">
            <DollarSign className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={holidaySearch.budgetRange}
              onChange={(e) => setHolidaySearch({ budgetRange: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              <option value="all">Any Budget Range</option>
              <option value="under15k">Under BDT 15,000 (Weekend Tours)</option>
              <option value="15k-30k">BDT 15,000 - 30,000</option>
              <option value="30k-80k">BDT 30,000 - 80,000 (Southeast Asia)</option>
              <option value="above80k">Above BDT 80,000 (Umrah & Dubai)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all duration-200 active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>{t('search.searchHolidays')}</span>
        </button>
      </div>
    </form>
  );
}

export default HolidaySearchTab;
