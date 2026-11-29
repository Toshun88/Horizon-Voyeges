'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Plane, Building2, Palmtree, FileCheck, Bus, Ship, Train } from 'lucide-react';
import { useSearchStore, SearchTabType } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';
import FlightSearchTab from './FlightSearchTab';

const TabSkeleton = () => (
  <div className="h-36 w-full rounded-xl bg-slate-100/80 animate-pulse" />
);

// Lazy-load non-default search tabs on demand so initial homepage compile & JS payload stay minimal
const HotelSearchTab = dynamic(() => import('./HotelSearchTab'), { loading: TabSkeleton });
const HolidaySearchTab = dynamic(() => import('./HolidaySearchTab'), { loading: TabSkeleton });
const VisaSearchTab = dynamic(() => import('./VisaSearchTab'), { loading: TabSkeleton });
const BusSearchTab = dynamic(() => import('./BusSearchTab'), { loading: TabSkeleton });
const LaunchSearchTab = dynamic(() => import('./LaunchSearchTab'), { loading: TabSkeleton });
const TrainSearchTab = dynamic(() => import('./TrainSearchTab'), { loading: TabSkeleton });
const BusLaunchSearchTab = dynamic(() => import('./BusLaunchSearchTab'), { loading: TabSkeleton });

export function SearchCard() {
  const { activeTab, setActiveTab } = useSearchStore();
  const { t } = useTranslation();

  const tabs: { id: SearchTabType; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: 'flights', label: t('search.flightsTab', 'Flights'), icon: Plane },
    { id: 'hotels', label: t('search.hotelsTab', 'Hotels'), icon: Building2 },
    { id: 'bus', label: 'Bus', icon: Bus, badge: 'BRTA' },
    { id: 'launch', label: 'Launch', icon: Ship, badge: 'BIWTA' },
    { id: 'train', label: 'Train', icon: Train, badge: 'Railway' },
    { id: 'holidays', label: t('search.holidaysTab', 'Holidays'), icon: Palmtree },
    { id: 'visa', label: t('search.visaTab', 'Visa'), icon: FileCheck },
  ];

  return (
    <div className="w-full max-w-full overflow-hidden bg-white rounded-2xl md:rounded-3xl shadow-float border border-slate-100 relative z-20">
      {/* Tab Navigation Header with Mobile Scroll Cue */}
      <div className="relative w-full max-w-full overflow-hidden">
        <div className="flex border-b border-slate-100 bg-slate-50/70 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x rounded-t-2xl md:rounded-t-3xl max-w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id || (tab.id === 'bus' && activeTab === 'bus-launch');
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-3.5 sm:py-4 text-xs sm:text-sm font-bold transition-all relative whitespace-nowrap shrink-0 min-h-[44px] ${
                  isActive
                    ? 'text-brand-navy bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] border-b-2 border-brand-orange'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-brand-orange' : 'text-slate-400'
                  }`}
                />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="bg-brand-teal text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Body */}
      <div className="p-3.5 sm:p-6 md:p-8">
        {activeTab === 'flights' && <FlightSearchTab />}
        {activeTab === 'hotels' && <HotelSearchTab />}
        {activeTab === 'bus' && <BusSearchTab />}
        {activeTab === 'launch' && <LaunchSearchTab />}
        {activeTab === 'train' && <TrainSearchTab />}
        {activeTab === 'holidays' && <HolidaySearchTab />}
        {activeTab === 'visa' && <VisaSearchTab />}
        {activeTab === 'bus-launch' && <BusLaunchSearchTab />}
      </div>
    </div>
  );
}

export default SearchCard;
