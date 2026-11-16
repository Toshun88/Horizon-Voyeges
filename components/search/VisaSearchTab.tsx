'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { FileCheck, Globe, Search } from 'lucide-react';
import { useSearchStore } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';

const VISA_COUNTRIES = [
  { country: 'Thailand', code: 'TH', type: 'TOURIST' },
  { country: 'Malaysia', code: 'MY', type: 'TOURIST' },
  { country: 'Singapore', code: 'SG', type: 'TOURIST' },
  { country: 'United Arab Emirates (Dubai)', code: 'AE', type: 'TOURIST' },
  { country: 'Saudi Arabia', code: 'SA', type: 'TOURIST / UMRAH' },
  { country: 'India', code: 'IN', type: 'TOURIST' },
  { country: 'United Kingdom', code: 'GB', type: 'TOURIST' },
  { country: 'United States', code: 'US', type: 'TOURIST' },
  { country: 'Canada', code: 'CA', type: 'TOURIST' },
  { country: 'Schengen / Europe', code: 'EU', type: 'TOURIST' },
];

export function VisaSearchTab() {
  const router = useRouter();
  const { t } = useTranslation();
  const { visaSearch, setVisaSearch } = useSearchStore();

  const handleCountryChange = (countryName: string) => {
    const found = VISA_COUNTRIES.find((c) => c.country === countryName);
    if (found) {
      setVisaSearch({
        country: found.country,
        countryCode: found.code,
        visaType: found.type,
      });
    } else {
      setVisaSearch({ country: countryName });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/visa?country=${encodeURIComponent(visaSearch.country)}`);
  };

  return (
    <form onSubmit={handleSearch} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Country */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.selectCountry')}
          </label>
          <div className="relative">
            <Globe className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={visaSearch.country}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              {VISA_COUNTRIES.map((c) => (
                <option key={c.code} value={c.country}>
                  {c.country} ({c.type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visa Category */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
            {t('search.visaType')}
          </label>
          <div className="relative">
            <FileCheck className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={visaSearch.visaType}
              onChange={(e) => setVisaSearch({ visaType: e.target.value })}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              <option value="TOURIST">Tourist / Holiday Visa</option>
              <option value="BUSINESS">Business / Conference Visa</option>
              <option value="STUDENT">Student Visa Assistance</option>
              <option value="MEDICAL">Medical Tourism Visa</option>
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
          <span>{t('search.getVisaDetails')}</span>
        </button>
      </div>
    </form>
  );
}

export default VisaSearchTab;
