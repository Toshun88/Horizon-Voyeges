'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Palmtree, Clock, Star, ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';

export interface PackageSummary {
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
  isHajjUmrah: boolean;
  featured: boolean;
  rating: number;
}

export function HolidayPackages({ packages }: { packages: PackageSummary[] }) {
  const { t, currency, locale } = useTranslation();

  return (
    <section className="py-14 bg-brand-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 text-brand-orange-hover text-xs font-bold mb-2">
              <Palmtree className="w-3.5 h-3.5" />
              <span>All-Inclusive Curated Itineraries</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.featuredPackages')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('home.featuredPackagesSub')}
            </p>
          </div>

          <Link
            href="/holidays"
            className="inline-flex items-center gap-1 text-sm font-bold text-brand-navy hover:text-brand-orange transition-colors"
          >
            <span>View All Packages ({packages.length})</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages
            .filter((p) => !p.isHajjUmrah)
            .slice(0, 3)
            .map((pkg) => (
              <div
                key={pkg.id}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-brand-orange overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                    <Image
                      src={pkg.mainImage}
                      alt={pkg.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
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
                      {pkg.destination}
                    </span>
                    <h3 className="font-bold text-slate-900 text-lg group-hover:text-brand-orange transition-colors mt-1 line-clamp-2 leading-snug">
                      {pkg.title}
                    </h3>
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
    </section>
  );
}

export default HolidayPackages;
