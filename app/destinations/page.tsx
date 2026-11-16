import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { Compass, MapPin, ArrowRight, Plane, Building2 } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Top Travel Destinations | Bangladesh & International | Horizon Voyages',
  description: 'Explore breathtaking destinations: Cox\'s Bazar, Sreemangal tea estates, Sajek Valley, Saint Martin coral island, Sundarbans, Dubai, Bangkok, Singapore and holy Makkah.',
};

export default async function DestinationsPage() {
  const destinations = await prisma.destination.findMany({
    orderBy: { isDomestic: 'desc' },
  });

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      <div className="bg-brand-navy text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange/20 text-brand-orange text-xs font-bold uppercase tracking-wider mb-2">
            <Compass className="w-3.5 h-3.5" />
            <span>Horizon World Guide</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            Explore Iconic Travel Destinations
          </h1>
          <p className="text-slate-300 text-sm mt-2 max-w-xl">
            From the world's longest unbroken sea beach in Cox's Bazar to glittering skyscrapers in Dubai and Southeast Asian tropical getaways.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.map((dest) => (
            <Link
              key={dest.id}
              href={`/destinations/${dest.slug}`}
              className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-card hover:shadow-card-hover hover:border-brand-orange transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-60 w-full overflow-hidden bg-slate-100">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-brand-navy/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                    {dest.country}
                  </span>
                </div>

                <div className="p-6">
                  <h3 className="font-extrabold text-slate-900 text-xl group-hover:text-brand-orange transition-colors">
                    {dest.name}
                  </h3>
                  <p className="text-xs font-semibold text-brand-teal mt-0.5">
                    {dest.tagline}
                  </p>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {dest.description}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/50">
                <span className="font-semibold text-slate-700">Best Season: {dest.topSeason}</span>
                <span className="font-bold text-brand-navy group-hover:text-brand-orange flex items-center gap-1 transition-colors">
                  <span>Explore Guide</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
