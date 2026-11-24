'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Plane, ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice, getTodayDateString } from '@/lib/utils';
import { useSearchStore } from '@/store/searchStore';

const DOMESTIC_ROUTES = [
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'CXB', toCity: "Cox's Bazar", minPrice: 3950, duration: '65m', airline: 'US-Bangla / Biman', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'CGP', toCity: 'Chattogram', minPrice: 3400, duration: '50m', airline: 'Biman / Novoair', image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'ZYL', toCity: 'Sylhet', minPrice: 3200, duration: '45m', airline: 'Biman / US-Bangla', image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'SPD', toCity: 'Saidpur', minPrice: 3300, duration: '55m', airline: 'Air Astra / Novoair', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'JSR', toCity: 'Jashore', minPrice: 3100, duration: '40m', airline: 'US-Bangla / Biman', image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'RJH', toCity: 'Rajshahi', minPrice: 3500, duration: '50m', airline: 'Novoair / Biman', image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=600&q=80' },
];

const INTL_ROUTES = [
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'DXB', toCity: 'Dubai', minPrice: 34500, duration: '5h 20m', airline: 'Emirates / Biman', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'BKK', toCity: 'Bangkok', minPrice: 23500, duration: '2h 30m', airline: 'Thai Airways / Biman', image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'SIN', toCity: 'Singapore', minPrice: 31000, duration: '4h 10m', airline: 'Singapore Airlines / US-Bangla', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'KUL', toCity: 'Kuala Lumpur', minPrice: 28000, duration: '3h 50m', airline: 'Malaysia Airlines / Batik Air', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'JED', toCity: 'Jeddah (Umrah)', minPrice: 44000, duration: '6h 20m', airline: 'Saudia / Biman', image: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=600&q=80' },
  { fromCode: 'DAC', fromCity: 'Dhaka', toCode: 'CCU', toCity: 'Kolkata', minPrice: 7800, duration: '45m', airline: 'IndiGo / Biman', image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80' },
];

export function PopularFlights() {
  const router = useRouter();
  const { t, currency, locale } = useTranslation();
  const { setFlightSearch } = useSearchStore();
  const [activeTab, setActiveTab] = useState<'domestic' | 'international'>('domestic');

  const routes = activeTab === 'domestic' ? DOMESTIC_ROUTES : INTL_ROUTES;

  const handleRouteClick = (route: typeof DOMESTIC_ROUTES[0]) => {
    setFlightSearch({
      fromAirport: route.fromCode,
      fromCity: route.fromCity,
      toAirport: route.toCode,
      toCity: route.toCity,
      tripType: 'oneWay',
    });

    const query = new URLSearchParams({
      tripType: 'oneWay',
      from: route.fromCode,
      to: route.toCode,
      fromCity: route.fromCity,
      toCity: route.toCity,
      departureDate: getTodayDateString(1),
      adults: '1',
      children: '0',
      infants: '0',
      cabinClass: 'ECONOMY',
    });

    router.push(`/flights?${query.toString()}`);
  };

  return (
    <section className="py-12 bg-brand-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-brand-navy text-xs font-bold mb-2">
              <Plane className="w-3.5 h-3.5 text-brand-teal" />
              <span>Lowest Fare Guarantee</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.popularFlights')}
            </h2>
          </div>

          {/* Domestic / Intl Toggle */}
          <div className="flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-sm max-w-full overflow-x-auto">
            <button
              onClick={() => setActiveTab('domestic')}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === 'domestic'
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-brand-navy'
              }`}
            >
              {t('home.domesticRoutes')}
            </button>
            <button
              onClick={() => setActiveTab('international')}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === 'international'
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-brand-navy'
              }`}
            >
              {t('home.internationalRoutes')}
            </button>
          </div>
        </div>

        {/* Route Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {routes.map((route) => (
            <div
              key={`${route.fromCode}-${route.toCode}`}
              onClick={() => handleRouteClick(route)}
              className="group cursor-pointer bg-white rounded-2xl border border-slate-200/80 hover:border-brand-orange p-3.5 sm:p-4 shadow-card hover:shadow-card-hover transition-all duration-200 flex items-center justify-between min-w-0"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden relative shrink-0">
                  {/* Image with unoptimized flag for reliable CDN loading */}
                  <Image
                    src={route.image}
                    alt={route.toCity}
                    fill
                    unoptimized
                    sizes="56px"
                    className="object-cover group-hover:scale-110 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-brand-navy/20" />
                </div>

                <div className="min-w-0 pr-1.5 flex-1">
                  <div className="flex items-center gap-1 sm:gap-1.5 font-bold text-brand-navy text-xs sm:text-sm md:text-base group-hover:text-brand-orange transition-colors truncate">
                    <span className="truncate">{route.fromCity}</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    <span className="truncate">{route.toCity}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">{route.airline}</p>
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-slate-400 mt-0.5">
                    <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                    <span>{route.duration} non-stop</span>
                  </span>
                </div>
              </div>

              <div className="text-right pl-2 sm:pl-3 border-l border-slate-100 shrink-0">
                <span className="block text-[9px] sm:text-[10px] text-slate-400 uppercase font-medium whitespace-nowrap">Starts from</span>
                <span className="font-extrabold text-brand-navy text-sm sm:text-base md:text-lg group-hover:text-brand-orange transition-colors whitespace-nowrap">
                  {formatPrice(route.minPrice, currency, locale)}
                </span>
                <span className="block text-[9px] sm:text-[10px] text-brand-teal font-semibold whitespace-nowrap">1-Click Book</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PopularFlights;
