'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, MapPin, ChevronRight, Heart } from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

export interface HotelSummary {
  id: string;
  name: string;
  slug: string;
  starRating: number;
  guestRating: number;
  reviewCount: number;
  location: string;
  city: string;
  mainImage: string;
  startingPrice: number;
  originalPrice: number;
  amenities: string[];
}

export function TopHotels({ hotels }: { hotels: HotelSummary[] }) {
  const { t, currency, locale } = useTranslation();
  const { toggleWishlist, isInWishlist } = useAuthStore();

  return (
    <section className="py-14 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-brand-teal-dark text-xs font-bold mb-2">
              <Star className="w-3.5 h-3.5 fill-current text-brand-orange" />
              <span>Handpicked Luxury Stays</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.topHotels')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('home.topHotelsSub')}
            </p>
          </div>

          <Link
            href="/hotels"
            className="inline-flex items-center gap-1 text-sm font-bold text-brand-navy hover:text-brand-orange transition-colors"
          >
            <span>Explore All Hotels (30+)</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {hotels.slice(0, 4).map((hotel) => {
            const isFav = isInWishlist(hotel.slug);
            return (
              <div
                key={hotel.id}
                className="group bg-white rounded-2xl border border-slate-200/90 hover:border-brand-orange overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Image with Star Badge */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <Image
                      src={hotel.mainImage}
                      alt={hotel.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg flex items-center gap-1 text-xs font-bold text-slate-800 shadow-sm">
                      <Star className="w-3.5 h-3.5 fill-brand-orange text-brand-orange" />
                      <span>{hotel.guestRating.toFixed(1)}</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({hotel.reviewCount})
                      </span>
                    </div>

                    <button
                      onClick={() => toggleWishlist(hotel.slug)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center text-slate-600 hover:text-rose-600 transition-colors shadow-sm"
                      aria-label="Save to wishlist"
                    >
                      <Heart
                        className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`}
                      />
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-4">
                    <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                      <span className="truncate">{hotel.city}, Bangladesh</span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-orange transition-colors line-clamp-1">
                      {hotel.name}
                    </h3>

                    {/* Star Rating Icons */}
                    <div className="flex items-center gap-0.5 mt-1.5">
                      {Array.from({ length: hotel.starRating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>

                    {/* Amenities tags */}
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {hotel.amenities.slice(0, 2).map((amenity, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium"
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer with Price */}
                <div className="p-4 pt-3 border-t border-slate-100 flex items-end justify-between bg-slate-50/50">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Starts from</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-extrabold text-brand-navy">
                        {formatPrice(hotel.startingPrice, currency, locale)}
                      </span>
                      <span className="text-[10px] text-slate-500">/ night</span>
                    </div>
                  </div>

                  <Link
                    href={`/hotels/${hotel.slug}`}
                    className="px-3.5 py-1.5 rounded-lg bg-brand-navy group-hover:bg-brand-orange text-white text-xs font-bold transition-colors"
                  >
                    View Deals
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default TopHotels;
