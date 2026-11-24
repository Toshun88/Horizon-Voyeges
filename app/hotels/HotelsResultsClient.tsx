'use client';

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  MapPin,
  Star,
  Heart,
  Filter,
  Check,
  Map as MapIcon,
  List,
  Wifi,
  Coffee,
  Waves,
  Sparkles,
  ChevronRight,
  RotateCcw,
  X,
} from 'lucide-react';
import type { HotelResult } from '@/services/interfaces';
import { useTranslation } from '@/lib/translations';
import { formatPrice, getTodayDateString } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

const AMENITY_OPTIONS = [
  'Free High-Speed Wi-Fi',
  'Infinity Pool',
  'Complimentary Breakfast',
  'Ocean View',
  'Beach Access',
  'Spa & Wellness',
  'Fitness Center',
  'Airport Shuttle',
];

export function HotelsResultsClient({ initialHotels = [] }: { initialHotels?: HotelResult[] }) {
  const searchParams = useSearchParams();
  const { t, currency, locale } = useTranslation();
  const { toggleWishlist, isInWishlist } = useAuthStore();
  const [isPending, startTransition] = useTransition();

  const destinationParam = searchParams.get('destination') || "Cox's Bazar";
  const checkInParam = searchParams.get('checkIn') || getTodayDateString(0);
  const checkOutParam = searchParams.get('checkOut') || getTodayDateString(2);
  const guestsParam = parseInt(searchParams.get('guests') || '2', 10);
  const roomsParam = parseInt(searchParams.get('rooms') || '1', 10);

  const [loading, setLoading] = useState(initialHotels.length === 0);
  const [hotels, setHotels] = useState<HotelResult[]>(initialHotels);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  // Filters
  const [selectedStars, setSelectedStars] = useState<number[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [minRating, setMinRating] = useState<number>(0);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  // Sorting
  const [sortBy, setSortBy] = useState<'recommended' | 'priceLow' | 'priceHigh' | 'rating'>('recommended');

  useEffect(() => {
    if (initialHotels.length > 0 && hotels === initialHotels) {
      return;
    }

    let isMounted = true;
    setLoading(true);

    const query = new URLSearchParams({
      destination: destinationParam,
      checkIn: checkInParam,
      checkOut: checkOutParam,
      guests: guestsParam.toString(),
      rooms: roomsParam.toString(),
    });

    fetch(`/api/hotels/search?${query.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success) {
          setHotels(data.hotels || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [destinationParam, checkInParam, checkOutParam, guestsParam, roomsParam]);

  const filteredHotels = useMemo(() => {
    return hotels
      .filter((h) => {
        if (selectedStars.length > 0 && !selectedStars.includes(h.starRating)) return false;
        if (h.startingPrice > maxPrice) return false;
        if (minRating > 0 && h.guestRating < minRating) return false;
        if (
          selectedAmenities.length > 0 &&
          !selectedAmenities.some((am) => h.amenities.includes(am))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priceLow') return a.startingPrice - b.startingPrice;
        if (sortBy === 'priceHigh') return b.startingPrice - a.startingPrice;
        if (sortBy === 'rating') return b.guestRating - a.guestRating;
        return 0; // recommended
      });
  }, [hotels, selectedStars, selectedAmenities, maxPrice, minRating, sortBy]);

  return (
    <div className="bg-brand-bg min-h-screen pb-16">
      {/* Modify search top strip */}
      <div className="bg-brand-navy text-white py-4 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-brand-orange" />
            <div>
              <h1 className="font-bold text-base sm:text-lg block">
                Hotels & Resorts in {destinationParam}
              </h1>
              <span className="text-xs text-slate-300">
                {checkInParam} &rarr; {checkOutParam} &bull; {guestsParam} Guests &bull; {roomsParam} Room
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-white/10 p-1 rounded-xl border border-white/20">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === 'list' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List View</span>
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === 'map' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map View</span>
              </button>
            </div>

            <Link
              href="/#search"
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-all border border-white/20 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Modify</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Filters Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-6 sticky top-24">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-brand-orange" />
                <h3 className="font-bold text-slate-900 text-sm">Filters</h3>
              </div>
              <button
                onClick={() => {
                  setSelectedStars([]);
                  setSelectedAmenities([]);
                  setMaxPrice(30000);
                  setMinRating(0);
                }}
                className="text-xs text-brand-teal font-semibold hover:underline"
              >
                Reset
              </button>
            </div>

            {/* Price Filter */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Max Price / Night
                </h4>
                <span className="text-xs font-extrabold text-brand-navy">
                  {formatPrice(maxPrice, currency, locale)}
                </span>
              </div>
              <input
                type="range"
                aria-label="Filter hotels by maximum price"
                min={3000}
                max={30000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
                className="w-full accent-brand-orange"
              />
            </div>

            {/* Star Rating */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Hotel Star Rating
              </h4>
              <div className="space-y-2">
                {[5, 4, 3].map((stars) => {
                  const checked = selectedStars.includes(stars);
                  return (
                    <label key={stars} className="flex items-center justify-between cursor-pointer text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setSelectedStars(
                              checked ? selectedStars.filter((s) => s !== stars) : [...selectedStars, stars]
                            );
                          }}
                          className="rounded text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                        />
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: stars }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400">{stars}-Star Luxury</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Amenities */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Popular Amenities
              </h4>
              <div className="space-y-2">
                {AMENITY_OPTIONS.map((amenity) => {
                  const checked = selectedAmenities.includes(amenity);
                  return (
                    <label key={amenity} className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedAmenities(
                            checked ? selectedAmenities.filter((a) => a !== amenity) : [...selectedAmenities, amenity]
                          );
                        }}
                        className="rounded text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                      />
                      <span>{amenity}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Guest Rating */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Guest Rating
              </h4>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Any', val: 0 },
                  { label: '4.5+', val: 4.5 },
                  { label: '4.8+', val: 4.8 },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={() => setMinRating(item.val)}
                    className={`p-2 rounded-lg text-xs font-bold border transition-colors ${
                      minRating === item.val
                        ? 'bg-brand-navy text-white border-brand-navy'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Results Main Area */}
          <div className="lg:col-span-9 space-y-4">
            {/* Top Sort / Counter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center justify-between w-full sm:w-auto gap-3">
                <div className="text-xs text-slate-600 font-medium">
                  Found <strong className="text-brand-navy">{filteredHotels.length}</strong> properties in {destinationParam}
                </div>

                {/* Mobile Filter Button */}
                <button
                  onClick={() => setFilterDrawerOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 transition-colors"
                  aria-label="Filter hotel results"
                >
                  <Filter className="w-3.5 h-3.5 text-brand-orange" />
                  <span>
                    Filters
                    {selectedStars.length > 0 || minRating > 0 || maxPrice < 30000
                      ? ` (${selectedStars.length + (minRating > 0 ? 1 : 0) + (maxPrice < 30000 ? 1 : 0)})`
                      : ''}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <span className="text-xs text-slate-400 font-medium">Sort by:</span>
                <select
                  aria-label="Sort hotels by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <option value="recommended">Horizon Recommended</option>
                  <option value="priceLow">Price (Lowest first)</option>
                  <option value="priceHigh">Price (Highest first)</option>
                  <option value="rating">Guest Rating (Highest first)</option>
                </select>
              </div>
            </div>

            {/* Interactive Static Map Toggle View */}
            {viewMode === 'map' && (
              <div className="bg-slate-200 rounded-2xl overflow-hidden border border-slate-300 relative h-96 flex items-center justify-center shadow-inner">
                {/* Visual Map Layout */}
                <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#0B2545_1px,transparent_1px)] [background-size:20px_20px]" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent flex flex-col justify-end p-6 text-white">
                  <h4 className="font-bold text-lg">Interactive Map of {destinationParam}</h4>
                  <p className="text-xs text-slate-200">
                    Showing verified beach resorts and hotels. Click any property pin to view room options.
                  </p>
                </div>

                {/* Simulated Hotel Pins on Map */}
                <div className="relative z-10 flex flex-wrap gap-4 p-4 max-w-lg justify-center">
                  {filteredHotels.slice(0, 5).map((h, i) => (
                    <Link
                      key={h.id}
                      href={`/hotels/${h.slug}`}
                      className="bg-white text-brand-navy px-3 py-1.5 rounded-xl shadow-lg border border-brand-orange flex items-center gap-2 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-brand-orange fill-brand-orange" />
                      <div className="text-left">
                        <span className="font-bold text-xs block leading-tight">{h.name.split(' ')[0]}</span>
                        <span className="text-[10px] text-slate-500 font-extrabold">{formatPrice(h.startingPrice, currency, locale)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Hotel Cards List */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse h-48" />
                ))}
              </div>
            ) : hotels.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
                <Building2 className="w-12 h-12 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-brand-navy">Live properties temporarily unavailable for {destinationParam}</h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  We could not find active verified property contracts or live Hotelbeds inventory for this location. Please contact our 24/7 travel desk at <strong className="text-brand-navy font-bold">+880 9612 004488</strong> for manual offline reservations.
                </p>
              </div>
            ) : filteredHotels.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                <Building2 className="w-12 h-12 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-brand-navy">No hotels match your filters</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try broadening your price or star rating filters to discover more properties in {destinationParam}.
                </p>
              </div>
            ) : (
              filteredHotels.map((hotel) => {
                const isFav = isInWishlist(hotel.slug);
                return (
                  <div
                    key={hotel.id}
                    className="contain-hotel-card group bg-white rounded-2xl border border-slate-200/90 hover:border-brand-orange shadow-card hover:shadow-card-hover transition-all duration-200 overflow-hidden flex flex-col md:flex-row"
                  >
                    {/* Hotel Image with carousel preview */}
                    <div className="relative md:w-72 h-56 md:h-auto overflow-hidden bg-slate-100 shrink-0">
                      <Image
                        src={hotel.mainImage}
                        alt={hotel.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 288px"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <button
                        onClick={() => toggleWishlist(hotel.slug)}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center text-slate-600 hover:text-rose-600 transition-colors shadow-sm"
                        aria-label="Save hotel"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>

                      <div className="absolute bottom-3 left-3 bg-brand-navy/85 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[10px] font-bold">
                        {hotel.starRating}-Star Hotel
                      </div>
                    </div>

                    {/* Middle Info Column */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Data Lineage & Provenance Badge */}
                        <div className="flex items-center gap-2 mb-2">
                          {hotel.source === 'demo' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              Sample data
                            </span>
                          ) : hotel.source === 'supplier' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Live Supplier Direct
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                              Verified Property
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            {hotel.dataFreshness || 'Verified listing'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span className="truncate">{hotel.location}, {hotel.city}</span>
                        </div>

                        <Link href={`/hotels/${hotel.slug}`}>
                          <h3 className="font-bold text-slate-900 text-base sm:text-lg group-hover:text-brand-orange transition-colors">
                            {hotel.name}
                          </h3>
                        </Link>

                        <div className="flex items-center gap-2 sm:gap-3 mt-2 flex-wrap">
                          <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg text-xs font-bold text-amber-900">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            <span>{hotel.guestRating.toFixed(1)}</span>
                          </div>
                          <span className="text-xs text-slate-500">
                            Very Good ({hotel.reviewCount} verified reviews)
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 mt-2 sm:mt-3 line-clamp-2 leading-relaxed">
                          {hotel.description}
                        </p>

                        {/* Amenities Pills */}
                        <div className="flex flex-wrap gap-1.5 mt-2 sm:mt-3">
                          {hotel.amenities.slice(0, 4).map((amenity, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-[11px] text-emerald-600 font-semibold mt-2 sm:mt-3 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Free Cancellation &bull; Pay at Hotel or Online with bKash</span>
                      </div>
                    </div>

                    {/* Price & Action Column */}
                    <div className="p-4 sm:p-5 bg-slate-50/70 md:w-52 border-t md:border-t-0 md:border-l border-slate-100 flex flex-col sm:flex-row md:flex-col justify-between items-start sm:items-center md:items-end gap-3">
                      <div className="text-left sm:text-right w-full">
                        <span className="text-[10px] text-slate-400 uppercase block">Starts from</span>
                        <div className="flex items-baseline justify-start sm:justify-end gap-1 mt-0.5">
                          <span className="text-xs text-slate-400 line-through">
                            {formatPrice(hotel.originalPrice, currency, locale)}
                          </span>
                          <span className="text-xl sm:text-2xl font-extrabold text-brand-navy">
                            {formatPrice(hotel.startingPrice, currency, locale)}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block">per night + taxes</span>
                      </div>

                      <Link
                        href={`/hotels/${hotel.slug}`}
                        className="w-full sm:w-auto md:w-full py-2.5 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold text-center transition-all shadow-sm active:scale-95 block shrink-0"
                      >
                        Select Room &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Slide-over Filter Drawer */}
      {filterDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setFilterDrawerOpen(false)}
          />
          <div className="relative w-full max-w-xs sm:max-w-sm bg-white h-full shadow-2xl z-10 flex flex-col p-5 overflow-y-auto pt-safe pb-safe">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-brand-orange" />
                <h3 className="font-bold text-slate-900 text-base">Filter Hotels</h3>
              </div>
              <button
                onClick={() => setFilterDrawerOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-6 flex-1">
              {/* Star Rating Filter */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                  Star Rating
                </h4>
                <div className="space-y-2">
                  {[5, 4, 3].map((star) => {
                    const isChecked = selectedStars.includes(star);
                    return (
                      <label key={star} className="flex items-center justify-between text-xs text-slate-700 cursor-pointer p-2 rounded-xl hover:bg-slate-50 border border-slate-100">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedStars(
                                isChecked
                                  ? selectedStars.filter((s) => s !== star)
                                  : [...selectedStars, star]
                              );
                            }}
                            className="rounded text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                          />
                          <div className="flex items-center gap-1">
                            {Array.from({ length: star }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-slate-500">{star}-Star</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Guest Rating Filter */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                  Guest Rating
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Any', value: 0 },
                    { label: '4.0+ Very Good', value: 4.0 },
                    { label: '4.5+ Excellent', value: 4.5 },
                  ].map((r) => (
                    <button
                      key={r.value}
                      onClick={() => setMinRating(r.value)}
                      className={`p-2 rounded-xl text-[11px] font-semibold text-center border transition-colors ${
                        minRating === r.value
                          ? 'border-brand-navy bg-brand-navy text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range Slider */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Max Price Per Night
                  </h4>
                  <span className="text-xs font-bold text-brand-orange">
                    {formatPrice(maxPrice, currency, locale)}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Filter hotels by maximum price"
                  min="2000"
                  max="35000"
                  step="1000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
                  className="w-full accent-brand-orange cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => {
                  setSelectedStars([]);
                  setSelectedAmenities([]);
                  setMaxPrice(30000);
                  setMinRating(0);
                }}
                className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </button>
              <button
                onClick={() => setFilterDrawerOpen(false)}
                className="flex-[2] py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-md"
              >
                Apply ({filteredHotels.length} Hotels)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HotelsResultsClient;
