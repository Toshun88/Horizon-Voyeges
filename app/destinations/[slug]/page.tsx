import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { MapPin, Plane, Building2, Palmtree, ArrowRight, Star, Clock } from 'lucide-react';
import type { Metadata } from 'next';
import CompactPlannerWidget from '@/components/ai-planner/CompactPlannerWidget';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const destination = await prisma.destination.findUnique({
    where: { slug },
  });

  if (!destination) {
    return { title: 'Destination Not Found | Horizon Voyages' };
  }

  return {
    title: `${destination.name} Travel Guide, Flights & Hotels | Horizon Voyages`,
    description: destination.description,
    openGraph: {
      title: `${destination.name} - ${destination.tagline}`,
      description: destination.description,
      images: [destination.image],
    },
  };
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const destination = await prisma.destination.findUnique({
    where: { slug },
  });

  if (!destination) {
    notFound();
  }

  // Find hotels in this destination/city
  const hotels = await prisma.hotel.findMany({
    where: {
      OR: [
        { city: { contains: destination.name } },
        { location: { contains: destination.name } },
        { area: { contains: destination.name } },
      ],
    },
    take: 3,
  });

  // Find holiday packages
  const packages = await prisma.package.findMany({
    where: {
      OR: [
        { destination: { contains: destination.name } },
        { title: { contains: destination.name } },
      ],
    },
    take: 3,
  });

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Hero Header */}
      <div className="relative h-80 sm:h-96 w-full bg-brand-navy overflow-hidden">
        <img
          src={destination.image}
          alt={destination.name}
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/40 to-transparent flex flex-col justify-end p-6 sm:p-12 max-w-7xl mx-auto">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider mb-2">
            {destination.country} &bull; Top Season: {destination.topSeason}
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white">
            {destination.name}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mt-1">
            {destination.tagline}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-12">
        {/* Destination Guide Overview */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-xl font-extrabold text-brand-navy">
            About {destination.name}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            {destination.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block uppercase text-[10px]">Popular Route</span>
              <strong className="text-slate-900 text-sm">{destination.popularFlight || 'Dhaka Direct Flights'}</strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block uppercase text-[10px]">Starting Flight Fare</span>
              <strong className="text-brand-orange text-sm">৳ {destination.minFlightPrice?.toLocaleString() || '3,950'}</strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block uppercase text-[10px]">Hotels Starting From</span>
              <strong className="text-brand-teal text-sm">৳ {destination.minHotelPrice?.toLocaleString() || '4,200'} / night</strong>
            </div>
          </div>
        </div>

        {/* Hotels in this destination */}
        {hotels.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-brand-navy">
                Top Hotels & Resorts in {destination.name}
              </h2>
              <Link href={`/hotels?destination=${encodeURIComponent(destination.name)}`} className="text-xs font-bold text-brand-orange hover:underline">
                View All Hotels &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {hotels.map((h) => (
                <Link
                  key={h.id}
                  href={`/hotels/${h.slug}`}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:border-brand-orange transition-all group"
                >
                  <div className="h-44 w-full bg-slate-100 overflow-hidden">
                    <img src={h.mainImage} alt={h.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-slate-900 text-sm group-hover:text-brand-orange truncate">{h.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{h.location}</p>
                    <div className="mt-3 flex justify-between items-center text-xs">
                      <span className="font-extrabold text-brand-navy">৳ {h.startingPrice.toLocaleString()} / night</span>
                      <span className="text-brand-teal font-bold">View Rooms &rarr;</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* AI Travel Planner Compact Callout */}
        <CompactPlannerWidget
          destinationName={destination.name}
          defaultDurationDays={3}
        />

        {/* Holiday Packages for this destination */}
        {packages.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-brand-navy">
                Featured Tour Packages for {destination.name}
              </h2>
              <Link href={`/holidays?destination=${encodeURIComponent(destination.name)}`} className="text-xs font-bold text-brand-orange hover:underline">
                View All Packages &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {packages.map((pkg) => (
                <Link
                  key={pkg.id}
                  href={`/holidays/${pkg.slug}`}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:border-brand-orange transition-all group"
                >
                  <div className="h-44 w-full bg-slate-100 overflow-hidden">
                    <img src={pkg.mainImage} alt={pkg.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-slate-900 text-sm group-hover:text-brand-orange line-clamp-1">{pkg.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{pkg.durationDays} Days / {pkg.durationNights} Nights</p>
                    <div className="mt-3 flex justify-between items-center text-xs">
                      <span className="font-extrabold text-brand-orange">৳ {pkg.pricePerPerson.toLocaleString()}</span>
                      <span className="text-brand-navy font-bold">Itinerary &rarr;</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
