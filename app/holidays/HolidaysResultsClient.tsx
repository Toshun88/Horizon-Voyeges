'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Palmtree, Clock, Star, MapPin, Filter, ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';

export interface PackageData {
  id: string;
  title: string;
  slug: string;
  destination: string;
  country: string;
  durationDays: number;
  durationNights: number;
  pricePerPerson: number;
  originalPrice: number;
  mainImage: string;
  description: string;
  isHajjUmrah: boolean;
  featured: boolean;
  rating: number;
}

export function HolidaysResultsClient({ packages }: { packages: PackageData[] }) {
  const searchParams = useSearchParams();
  const { t, currency, locale } = useTranslation();

  const typeParam = searchParams.get('type') || '';
  const destinationParam = searchParams.get('destination') || '';

  const [category, setCategory] = useState<'all' | 'domestic' | 'international' | 'umrah'>(
    typeParam === 'umrah' ? 'umrah' : 'all'
  );
  const [maxBudget, setMaxBudget] = useState<number>(200000);
  const [durationFilter, setDurationFilter] = useState<'all' | 'weekend' | 'extended'>('all');

  const counts = useMemo(() => {
    const umrah = packages.filter((p) => p.isHajjUmrah).length;
    const domestic = packages.filter((p) => p.country === 'Bangladesh' && !p.isHajjUmrah).length;
    const international = packages.filter((p) => p.country !== 'Bangladesh' && !p.isHajjUmrah).length;
    return { all: packages.length, domestic, international, umrah };
  }, [packages]);

  const filteredPackages = useMemo(() => {
    const destTokens = destinationParam
      .toLowerCase()
      .split(/[\s,&/()-]+/)
      .map((tok) => tok.trim())
      .filter((tok) => tok.length >= 3 && !['and', 'the', 'tour', 'packages'].includes(tok));

    return packages.filter((pkg) => {
      if (category === 'umrah' && !pkg.isHajjUmrah) return false;
      if (category === 'domestic' && (pkg.country !== 'Bangladesh' || pkg.isHajjUmrah)) return false;
      if (category === 'international' && (pkg.country === 'Bangladesh' || pkg.isHajjUmrah)) return false;

      if (destinationParam) {
        const haystack = `${pkg.destination} ${pkg.country} ${pkg.title}`.toLowerCase();
        const directMatch = haystack.includes(destinationParam.toLowerCase());
        const tokenMatch = destTokens.length > 0 && destTokens.some((tok) => haystack.includes(tok));
        if (!directMatch && !tokenMatch) return false;
      }

      if (pkg.pricePerPerson > maxBudget) return false;

      if (durationFilter === 'weekend' && pkg.durationDays > 3) return false;
      if (durationFilter === 'extended' && pkg.durationDays <= 3) return false;

      return true;
    });
  }, [packages, category, destinationParam, maxBudget, durationFilter]);

  return (
    <div className="bg-brand-bg min-h-screen pb-16">
      {/* Header */}
      <div className="bg-brand-navy text-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider block mb-1">
            Curated Vacation Itineraries
          </span>
          <h1 className="text-3xl font-extrabold text-white">
            Holiday Packages & Guided Tours
          </h1>
          <p className="text-slate-300 text-sm mt-1 max-w-xl">
            Explore Bangladesh&apos;s cloud-capped hills and coral beaches or travel abroad to Thailand, Dubai, Singapore &amp; Malaysia, Nepal, and holy Makkah.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-8 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All Packages (${counts.all})` },
              { id: 'domestic', label: `Bangladesh Domestic (${counts.domestic})` },
              { id: 'international', label: `International (${counts.international})` },
              { id: 'umrah', label: `Umrah & Spiritual (${counts.umrah})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategory(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  category === tab.id
                    ? 'bg-brand-navy text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-brand-navy'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {destinationParam && (
            <Link
              href="/holidays"
              className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-brand-navy hover:bg-amber-100 transition-colors"
            >
              Filter: {destinationParam} &times; Clear
            </Link>
          )}
        </div>

        {/* 3-Column Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="group bg-white rounded-2xl border border-slate-200/90 hover:border-brand-orange overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-56 w-full overflow-hidden bg-slate-100">
                  <img
                    src={pkg.mainImage}
                    alt={pkg.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-brand-navy/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-bold text-white flex items-center gap-1.5 shadow-sm">
                    <Clock className="w-3.5 h-3.5 text-brand-orange" />
                    <span>
                      {pkg.durationDays}D / {pkg.durationNights}N
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 bg-white/95 px-2 py-1 rounded-lg text-xs font-bold text-slate-800 flex items-center gap-1 shadow-sm">
                    <Star className="w-3 h-3 fill-brand-orange text-brand-orange" />
                    <span>{pkg.rating.toFixed(1)}</span>
                  </div>
                </div>

                <div className="p-5">
                  <span className="text-xs font-bold text-brand-teal uppercase tracking-wider">
                    {pkg.destination} &bull; {pkg.country}
                  </span>
                  <h3 className="font-bold text-slate-900 text-lg group-hover:text-brand-orange transition-colors mt-1 line-clamp-2 leading-snug">
                    {pkg.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {pkg.description}
                  </p>
                </div>
              </div>

              <div className="p-5 pt-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Starting from</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold text-brand-navy">
                      {formatPrice(pkg.pricePerPerson, currency, locale)}
                    </span>
                    <span className="text-xs text-slate-500">/ person</span>
                  </div>
                </div>

                <Link
                  href={`/holidays/${pkg.slug}`}
                  className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-md active:scale-95"
                >
                  View Itinerary
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HolidaysResultsClient;
