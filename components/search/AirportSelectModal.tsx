'use client';

import React, { useState, useMemo } from 'react';
import { Search, MapPin, Plane, X } from 'lucide-react';

export interface AirportOption {
  code: string;
  name: string;
  city: string;
  country: string;
  isDomestic: boolean;
}

// 40 Seeded airports for instant client-side autocomplete
export const AIRPORT_LIST: AirportOption[] = [
  // Bangladesh
  { code: 'DAC', name: 'Hazrat Shahjalal International Airport', city: 'Dhaka', country: 'Bangladesh', isDomestic: true },
  { code: 'CXB', name: "Cox's Bazar Airport", city: "Cox's Bazar", country: 'Bangladesh', isDomestic: true },
  { code: 'CGP', name: 'Shah Amanat International Airport', city: 'Chattogram', country: 'Bangladesh', isDomestic: true },
  { code: 'ZYL', name: 'Osmani International Airport', city: 'Sylhet', country: 'Bangladesh', isDomestic: true },
  { code: 'JSR', name: 'Jashore Airport', city: 'Jashore', country: 'Bangladesh', isDomestic: true },
  { code: 'RJH', name: 'Shah Makhdum Airport', city: 'Rajshahi', country: 'Bangladesh', isDomestic: true },
  { code: 'SPD', name: 'Saidpur Airport', city: 'Saidpur', country: 'Bangladesh', isDomestic: true },
  { code: 'BZL', name: 'Barishal Airport', city: 'Barishal', country: 'Bangladesh', isDomestic: true },
  { code: 'IRK', name: 'Ishwardi Airport', city: 'Ishwardi', country: 'Bangladesh', isDomestic: true },
  { code: 'TKR', name: 'Thakurgaon Airport', city: 'Thakurgaon', country: 'Bangladesh', isDomestic: true },

  // Middle East
  { code: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'United Arab Emirates', isDomestic: false },
  { code: 'AUH', name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'United Arab Emirates', isDomestic: false },
  { code: 'SHJ', name: 'Sharjah International Airport', city: 'Sharjah', country: 'United Arab Emirates', isDomestic: false },
  { code: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar', isDomestic: false },
  { code: 'JED', name: 'King Abdulaziz International Airport', city: 'Jeddah', country: 'Saudi Arabia', isDomestic: false },
  { code: 'MED', name: 'Prince Mohammad Bin Abdulaziz Airport', city: 'Madinah', country: 'Saudi Arabia', isDomestic: false },
  { code: 'RUH', name: 'King Khalid International Airport', city: 'Riyadh', country: 'Saudi Arabia', isDomestic: false },
  { code: 'KWI', name: 'Kuwait International Airport', city: 'Kuwait City', country: 'Kuwait', isDomestic: false },
  { code: 'MCT', name: 'Muscat International Airport', city: 'Muscat', country: 'Oman', isDomestic: false },
  { code: 'BAH', name: 'Bahrain International Airport', city: 'Manama', country: 'Bahrain', isDomestic: false },

  // Southeast & East Asia
  { code: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand', isDomestic: false },
  { code: 'DMK', name: 'Don Mueang International Airport', city: 'Bangkok', country: 'Thailand', isDomestic: false },
  { code: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore', isDomestic: false },
  { code: 'KUL', name: 'Kuala Lumpur International Airport', city: 'Kuala Lumpur', country: 'Malaysia', isDomestic: false },
  { code: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong', isDomestic: false },
  { code: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan', isDomestic: false },
  { code: 'ICN', name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea', isDomestic: false },
  { code: 'CAN', name: 'Guangzhou Baiyun International Airport', city: 'Guangzhou', country: 'China', isDomestic: false },
  { code: 'KMG', name: 'Kunming Changshui International Airport', city: 'Kunming', country: 'China', isDomestic: false },

  // South Asia
  { code: 'CCU', name: 'Netaji Subhash Chandra Bose International Airport', city: 'Kolkata', country: 'India', isDomestic: false },
  { code: 'DEL', name: 'Indira Gandhi International Airport', city: 'Delhi', country: 'India', isDomestic: false },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj Airport', city: 'Mumbai', country: 'India', isDomestic: false },
  { code: 'MAA', name: 'Chennai International Airport', city: 'Chennai', country: 'India', isDomestic: false },
  { code: 'KTM', name: 'Tribhuvan International Airport', city: 'Kathmandu', country: 'Nepal', isDomestic: false },
  { code: 'CMB', name: 'Bandaranaike International Airport', city: 'Colombo', country: 'Sri Lanka', isDomestic: false },
  { code: 'MLE', name: 'Velana International Airport', city: 'Male', country: 'Maldives', isDomestic: false },

  // Long Haul
  { code: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom', isDomestic: false },
  { code: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'United States', isDomestic: false },
  { code: 'YYZ', name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada', isDomestic: false },
  { code: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia', isDomestic: false },
];

interface AirportSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (airport: AirportOption) => void;
  title: string;
}

export function AirportSelectModal({
  isOpen,
  onClose,
  onSelect,
  title,
}: AirportSelectModalProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'domestic' | 'international'>('all');

  const filteredAirports = useMemo(() => {
    return AIRPORT_LIST.filter((item) => {
      const matchesSearch =
        item.city.toLowerCase().includes(search.toLowerCase()) ||
        item.code.toLowerCase().includes(search.toLowerCase()) ||
        item.country.toLowerCase().includes(search.toLowerCase()) ||
        item.name.toLowerCase().includes(search.toLowerCase());

      if (tab === 'domestic') return matchesSearch && item.isDomestic;
      if (tab === 'international') return matchesSearch && !item.isDomestic;
      return matchesSearch;
    });
  }, [search, tab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] sm:max-h-[85vh] z-10 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">{title}</h3>
            <p className="text-[11px] sm:text-xs text-slate-500">Select departure or destination airport</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by city, country or 3-letter IATA code (e.g. DAC, Dubai)"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange bg-slate-50 focus:bg-white"
            />
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex gap-1.5 sm:gap-2 mt-3 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setTab('all')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'all'
                  ? 'bg-brand-navy text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Airports ({AIRPORT_LIST.length})
            </button>
            <button
              onClick={() => setTab('domestic')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'domestic'
                  ? 'bg-brand-navy text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Bangladesh Domestic
            </button>
            <button
              onClick={() => setTab('international')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'international'
                  ? 'bg-brand-navy text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              International Direct
            </button>
          </div>
        </div>

        {/* Airport Items List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-slate-100">
          {filteredAirports.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No airports found matching "{search}"
            </div>
          ) : (
            filteredAirports.map((airport) => (
              <button
                key={airport.code}
                onClick={() => {
                  onSelect(airport);
                  onClose();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-brand-orange/10 flex items-center justify-center text-slate-500 group-hover:text-brand-orange transition-colors">
                    <Plane className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{airport.city}</span>
                      <span className="text-xs text-slate-500">&bull; {airport.country}</span>
                    </div>
                    <p className="text-xs text-slate-400 truncate max-w-[150px] sm:max-w-xs">{airport.name}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="inline-block px-2 py-1 rounded bg-slate-100 group-hover:bg-brand-navy group-hover:text-white font-mono font-bold text-xs text-slate-700 transition-colors">
                    {airport.code}
                  </span>
                  {airport.isDomestic && (
                    <span className="block text-[10px] text-brand-teal font-semibold mt-0.5">
                      Domestic
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default AirportSelectModal;
