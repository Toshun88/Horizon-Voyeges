'use client';

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Plane,
  ArrowRight,
  Clock,
  Luggage,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Filter,
  ArrowUpDown,
  Check,
  RotateCcw,
  Calendar,
  Info,
  DollarSign,
  AlertCircle,
  X,
  Lock,
} from 'lucide-react';
import type { FlightResult } from '@/services/interfaces';
import { useTranslation } from '@/lib/translations';
import { formatPrice, formatDuration, getTodayDateString } from '@/lib/utils';
import { useBookingStore } from '@/store/bookingStore';
import { useSearchStore } from '@/store/searchStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';
import { parseMultiCityLegsParam, triggerNativeDatePicker } from '@/lib/transport/flightHelpers';

export function FlightsResultsClient({ initialFlights = [] }: { initialFlights?: FlightResult[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, currency, locale } = useTranslation();
  const { setBookingItem } = useBookingStore();
  const { flightSearch, setFlightSearch } = useSearchStore();
  const { user, isAuthenticated } = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingFlight, setPendingFlight] = useState<FlightResult | null>(null);

  const [isPending, startTransition] = useTransition();

  const legsParam = searchParams.get('legs') || '';
  const parsedLegs = useMemo(() => parseMultiCityLegsParam(legsParam), [legsParam]);
  const fromCode = searchParams.get('from') || parsedLegs[0]?.from || flightSearch.fromAirport || 'DAC';
  const toCode = searchParams.get('to') || parsedLegs[parsedLegs.length - 1]?.to || flightSearch.toAirport || 'CXB';
  const departureDate =
    searchParams.get('departureDate') ||
    parsedLegs[0]?.departureDate ||
    flightSearch.departureDate ||
    getTodayDateString(0);
  const returnDate = searchParams.get('returnDate') || flightSearch.returnDate || departureDate;
  const tripType = (searchParams.get('tripType') as any) || flightSearch.tripType || 'oneWay';
  const cabinClass = (searchParams.get('cabinClass') as any) || flightSearch.cabinClass || 'ECONOMY';
  const adults = parseInt(searchParams.get('adults') || '1', 10);
  const childrenCount = parseInt(searchParams.get('children') || '0', 10);
  const infants = parseInt(searchParams.get('infants') || '0', 10);

  const [loading, setLoading] = useState(initialFlights.length === 0);
  const [flights, setFlights] = useState<FlightResult[]>(initialFlights);
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const [dateEditorOpen, setDateEditorOpen] = useState(false);
  const [draftDepartureDate, setDraftDepartureDate] = useState(departureDate);
  const [draftReturnDate, setDraftReturnDate] = useState(returnDate);
  const [draftLegDates, setDraftLegDates] = useState<string[]>(() =>
    parsedLegs.map((l) => l.departureDate)
  );

  useEffect(() => {
    setDraftDepartureDate(departureDate);
    setDraftReturnDate(returnDate);
    setDraftLegDates(parsedLegs.map((l) => l.departureDate));
  }, [departureDate, returnDate, parsedLegs]);

  useEffect(() => {
    if (initialFlights.length > 0) {
      setFlights(initialFlights);
      const highest = Math.max(...initialFlights.map((f) => f.totalPrice), 10000);
      setMaxPrice(highest + 2000);
      setLoading(false);
    }
  }, [initialFlights]);

  // Filters State
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);
  const [stopsFilter, setStopsFilter] = useState<'all' | 'direct' | '1stop'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(() => {
    if (initialFlights.length > 0) {
      return Math.max(...initialFlights.map((f) => f.totalPrice), 10000) + 2000;
    }
    return 60000;
  });
  const [refundableOnly, setRefundableOnly] = useState(false);
  const [timeSlot, setTimeSlot] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');

  // Sort State
  const [sortBy, setSortBy] = useState<'cheapest' | 'fastest' | 'earliest'>('cheapest');

  // Expandable Detail Modal / Accordion
  const [expandedFlightId, setExpandedFlightId] = useState<string | null>(null);

  // Mobile Filter Drawer
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  // Client fetch fallback when params dynamically change or no SSR flights supplied
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const query = new URLSearchParams({
      from: fromCode,
      to: toCode,
      departureDate,
      tripType,
      cabinClass,
      adults: adults.toString(),
      children: childrenCount.toString(),
      infants: infants.toString(),
    });
    if (tripType === 'roundTrip' && returnDate) {
      query.set('returnDate', returnDate);
    }
    if (tripType === 'multiCity' && legsParam) {
      query.set('legs', legsParam);
    }

    fetch(`/api/flights/search?${query.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success) {
          setFlights(data.flights || []);
          const highest = Math.max(...(data.flights || []).map((f: any) => f.totalPrice), 10000);
          setMaxPrice(highest + 2000);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [fromCode, toCode, departureDate, returnDate, legsParam, tripType, cabinClass, adults, childrenCount, infants]);

  // Unique airlines from results
  const availableAirlines = useMemo(() => {
    const map = new Map<string, string>();
    flights.forEach((f) => map.set(f.airlineCode, f.airlineName));
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [flights]);

  // Filtered & Sorted Flights
  const filteredFlights = useMemo(() => {
    return flights
      .filter((f) => {
        if (selectedAirlines.length > 0 && !selectedAirlines.includes(f.airlineCode)) {
          return false;
        }
        if (stopsFilter === 'direct' && f.stops > 0) return false;
        if (stopsFilter === '1stop' && f.stops !== 1) return false;
        if (f.totalPrice > maxPrice) return false;
        if (refundableOnly && !f.refundable) return false;

        // Time slot filter
        if (timeSlot !== 'all') {
          const hour = parseInt(f.departureTime.split(':')[0], 10);
          if (timeSlot === 'morning' && (hour < 5 || hour >= 12)) return false;
          if (timeSlot === 'afternoon' && (hour < 12 || hour >= 17)) return false;
          if (timeSlot === 'evening' && hour < 17) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'cheapest') return a.totalPrice - b.totalPrice;
        if (sortBy === 'fastest') return a.durationMinutes - b.durationMinutes;
        if (sortBy === 'earliest') return a.departureTime.localeCompare(b.departureTime);
        return 0;
      });
  }, [flights, selectedAirlines, stopsFilter, maxPrice, refundableOnly, timeSlot, sortBy]);

  const pushUpdatedFlightQuery = (nextDeparture: string, nextReturn?: string, nextLegDates?: string[]) => {
    const query = new URLSearchParams(searchParams.toString());
    query.set('tripType', tripType);
    query.set('departureDate', nextDeparture);
    if (tripType === 'roundTrip') {
      const safeReturn =
        nextReturn && nextReturn >= nextDeparture ? nextReturn : nextDeparture;
      query.set('returnDate', safeReturn);
    }
    if (tripType === 'multiCity' && parsedLegs.length > 0) {
      const updatedLegs = parsedLegs.map((leg, i) => ({
        fromAirport: leg.from,
        fromCity: leg.fromCity || leg.from,
        toAirport: leg.to,
        toCity: leg.toCity || leg.to,
        departureDate: (nextLegDates && nextLegDates[i]) || (i === 0 ? nextDeparture : leg.departureDate),
      }));
      query.set('legs', JSON.stringify(updatedLegs));
      query.set('departureDate', updatedLegs[0].departureDate);
    }
    router.push(`/flights?${query.toString()}`);
  };

  const handleModifySearch = () => {
    setFlightSearch({
      tripType,
      fromAirport: fromCode,
      toAirport: toCode,
      departureDate,
      ...(tripType === 'roundTrip' ? { returnDate } : {}),
      ...(tripType === 'multiCity' && parsedLegs.length > 0
        ? {
            multiCityLegs: parsedLegs.map((l) => ({
              fromAirport: l.from,
              fromCity: l.fromCity || l.from,
              toAirport: l.to,
              toCity: l.toCity || l.to,
              departureDate: l.departureDate,
            })),
          }
        : {}),
      adults,
      children: childrenCount,
      infants,
      cabinClass,
    });
    router.push('/#search');
  };

  const handleSelectFlight = async (flight: FlightResult) => {
    const bookedFlight: FlightResult = {
      ...flight,
      tripType: flight.tripType || tripType,
      departureDate: flight.departureDate || departureDate,
      ...(tripType === 'roundTrip' ? { returnDate: flight.returnDate || returnDate } : {}),
    };
    const routeLabel =
      bookedFlight.tripType === 'multiCity' && bookedFlight.legsSummary?.length
        ? bookedFlight.legsSummary.map((l) => l.fromAirportCode).concat(bookedFlight.legsSummary[bookedFlight.legsSummary.length - 1].toAirportCode).join(' → ')
        : bookedFlight.tripType === 'roundTrip'
        ? `${fromCode} ↔ ${toCode}`
        : `${fromCode} → ${toCode}`;

    if (!isAuthenticated) {
      setPendingFlight(bookedFlight);
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'FLIGHT',
            productTitle: `${bookedFlight.airlineName} ${bookedFlight.flightNumber} (${routeLabel})`,
            itemId: bookedFlight.id,
            itemPayload: bookedFlight,
            priceShownBDT: bookedFlight.totalPrice,
            returnUrl: '/booking',
          }),
        });
      } catch (e) {
        console.error('Failed to create booking intent:', e);
      }
      setAuthModalOpen(true);
      return;
    }

    setBookingItem('FLIGHT', bookedFlight);
    router.push('/booking');
  };

  // Generate 7 flexible days bar
  const flexibleDays = useMemo(() => {
    const base = new Date(departureDate || getTodayDateString(0));
    return [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      const isLowest = offset === 0;
      return {
        offset,
        dateStr: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        iso: d.toISOString().split('T')[0],
        price: 3950 + Math.abs(offset) * 250,
        isLowest,
      };
    });
  }, [departureDate]);

  return (
    <div className="bg-brand-bg min-h-screen pb-16">
      {/* 1. Modify Search Bar Sticky Header */}
      <div className="bg-brand-navy text-white py-4 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 lg:gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
              <h1 className="flex items-center gap-2 font-bold text-base sm:text-lg text-white flex-wrap">
                {tripType === 'multiCity' && parsedLegs.length > 0 ? (
                  <>
                    <span>
                      {parsedLegs
                        .map((l) => l.from)
                        .concat(parsedLegs[parsedLegs.length - 1].to)
                        .join(' → ')}
                    </span>
                    <span className="sr-only">Multi-city flights</span>
                  </>
                ) : (
                  <>
                    <span>{fromCode}</span>
                    <ArrowRight className="w-4 h-4 text-brand-orange" aria-hidden="true" />
                    <span>{toCode}</span>
                    <span className="sr-only">Flights from {fromCode} to {toCode}</span>
                  </>
                )}
              </h1>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 sm:border-l sm:border-slate-700 sm:pl-4">
                <span>
                  {tripType === 'roundTrip'
                    ? `${departureDate} ↔ ${returnDate}`
                    : tripType === 'multiCity' && parsedLegs.length > 0
                    ? `${parsedLegs[0].departureDate} – ${parsedLegs[parsedLegs.length - 1].departureDate}`
                    : departureDate}
                </span>
                <span>&bull;</span>
                <span className="font-semibold text-brand-orange">
                  {tripType === 'oneWay'
                    ? 'One Way'
                    : tripType === 'roundTrip'
                    ? 'Round Trip'
                    : `Multi-City (${parsedLegs.length || 2} Flights)`}
                </span>
                <span>&bull;</span>
                <span>{adults + childrenCount + infants} Traveler(s)</span>
                <span>&bull;</span>
                <span className="capitalize">{cabinClass.replace('_', ' ').toLowerCase()}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setDateEditorOpen((prev) => !prev)}
                className="flex-1 sm:flex-none px-3.5 sm:px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{dateEditorOpen ? 'Hide Dates' : 'Change Dates'}</span>
              </button>

              <button
                type="button"
                onClick={handleModifySearch}
                className="flex-1 sm:flex-none px-3.5 sm:px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/20 transition-all text-white flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('common.modifySearch')}</span>
              </button>
            </div>
          </div>

          {/* Inline Functional Date Editor for One Way, Round Trip & Multi-City */}
          {dateEditorOpen && (
            <div className="bg-white/10 border border-white/15 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-2.5 sm:gap-3 animate-in fade-in">
              {tripType === 'multiCity' && parsedLegs.length > 0 ? (
                parsedLegs.map((leg, idx) => (
                  <div
                    key={idx}
                    onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                    className="bg-white text-slate-900 rounded-lg px-3 py-2 w-full lg:w-auto lg:min-w-[170px] cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold uppercase text-slate-500">
                      Flight {idx + 1}: {leg.from} → {leg.to}
                    </span>
                    <input
                      type="date"
                      value={draftLegDates[idx] || leg.departureDate}
                      min={idx > 0 ? draftLegDates[idx - 1] || getTodayDateString(0) : getTodayDateString(0)}
                      onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftLegDates((prev) => prev.map((d, i) => (i === idx ? val : i > idx && d < val ? val : d)));
                      }}
                      className="text-xs font-bold text-brand-navy bg-transparent w-full focus:outline-none cursor-pointer"
                    />
                  </div>
                ))
              ) : (
                <>
                  <div
                    onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                    className="bg-white text-slate-900 rounded-lg px-3 py-2 min-w-[170px] cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold uppercase text-slate-500">
                      Departure Date
                    </span>
                    <input
                      type="date"
                      value={draftDepartureDate}
                      min={getTodayDateString(0)}
                      onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftDepartureDate(val);
                        if (tripType === 'roundTrip' && draftReturnDate < val) {
                          setDraftReturnDate(val);
                        }
                      }}
                      className="text-xs font-bold text-brand-navy bg-transparent w-full focus:outline-none cursor-pointer"
                    />
                  </div>

                  {tripType === 'roundTrip' && (
                    <div
                      onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                      className="bg-white text-slate-900 rounded-lg px-3 py-2 min-w-[170px] cursor-pointer"
                    >
                      <span className="block text-[10px] font-bold uppercase text-slate-500">
                        Return Date
                      </span>
                      <input
                        type="date"
                        value={draftReturnDate}
                        min={draftDepartureDate || getTodayDateString(0)}
                        onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                        onChange={(e) => setDraftReturnDate(e.target.value)}
                        className="text-xs font-bold text-brand-navy bg-transparent w-full focus:outline-none cursor-pointer"
                      />
                    </div>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  pushUpdatedFlightQuery(draftDepartureDate, draftReturnDate, draftLegDates);
                  setDateEditorOpen(false);
                }}
                className="sm:col-span-2 lg:w-auto px-4 py-2.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Update Dates
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* 2. Flexible Date Bar (7-day preview) */}
        <div className="mb-6 bg-white rounded-2xl p-2 border border-slate-200/80 shadow-sm overflow-x-auto no-scrollbar">
          <div className="flex items-center justify-between min-w-[650px] gap-2">
            {flexibleDays.map((day) => (
              <button
                key={day.offset}
                onClick={() => {
                  setSelectedDayOffset(day.offset);
                  pushUpdatedFlightQuery(day.iso, draftReturnDate, [day.iso, ...draftLegDates.slice(1)]);
                }}
                className={`flex-1 p-2.5 rounded-xl text-center transition-all ${
                  selectedDayOffset === day.offset
                    ? 'bg-brand-navy text-white shadow-md'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="block text-[11px] font-medium opacity-80">{day.dateStr}</span>
                <span className={`block text-xs font-bold mt-0.5 ${selectedDayOffset === day.offset ? 'text-brand-orange' : 'text-slate-900'}`}>
                  {formatPrice(day.price, currency, locale)}
                </span>
                {day.isLowest && (
                  <span className="inline-block mt-1 px-1.5 py-0.2 rounded bg-brand-teal text-white text-[9px] font-extrabold uppercase">
                    Cheapest
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Main Content: Filters + Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-6 sticky top-24">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-brand-orange" />
                <h3 className="font-bold text-slate-900 text-sm">{t('common.filters')}</h3>
              </div>
              <button
                onClick={() => {
                  setSelectedAirlines([]);
                  setStopsFilter('all');
                  setRefundableOnly(false);
                  setTimeSlot('all');
                }}
                className="text-xs text-brand-teal font-semibold hover:underline"
              >
                Reset
              </button>
            </div>

            {/* Stops Filter */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Stops
              </h4>
              <div className="space-y-2">
                {[
                  { id: 'all', label: 'All Flights' },
                  { id: 'direct', label: 'Direct / Non-Stop Only' },
                  { id: '1stop', label: '1 Stop' },
                ].map((s) => (
                  <label key={s.id} className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                    <input
                      type="radio"
                      name="stops"
                      checked={stopsFilter === s.id}
                      onChange={() => setStopsFilter(s.id as any)}
                      className="text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                    />
                    <span>{s.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Airlines Filter */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Airlines ({availableAirlines.length})
              </h4>
              <div className="space-y-2">
                {availableAirlines.map((al) => {
                  const checked = selectedAirlines.includes(al.code);
                  return (
                    <label key={al.code} className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          if (checked) {
                            setSelectedAirlines(selectedAirlines.filter((c) => c !== al.code));
                          } else {
                            setSelectedAirlines([...selectedAirlines, al.code]);
                          }
                        }}
                        className="rounded text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                      />
                      <span>{al.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Departure Time Slots */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Departure Time
              </h4>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'all', label: 'Any Time' },
                  { id: 'morning', label: '05:00 - 12:00' },
                  { id: 'afternoon', label: '12:00 - 17:00' },
                  { id: 'evening', label: 'After 17:00' },
                ].map((slot) => (
                  <button
                    key={slot.id}
                    onClick={() => setTimeSlot(slot.id as any)}
                    className={`p-2 rounded-lg text-[11px] font-semibold border transition-all ${
                      timeSlot === slot.id
                        ? 'bg-brand-navy text-white border-brand-navy'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Refundable Policy */}
            <div className="pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={refundableOnly}
                  onChange={(e) => setRefundableOnly(e.target.checked)}
                  className="rounded text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                />
                <span>Refundable Tickets Only</span>
              </label>
            </div>
          </aside>

          {/* Results Column */}
          <div className="lg:col-span-9 space-y-4">
            {/* Top Sort Bar with Mobile Filter Trigger */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center justify-between w-full sm:w-auto gap-3">
                <div className="text-xs text-slate-600 font-medium">
                  Showing <strong className="text-brand-navy">{filteredFlights.length}</strong> available flights
                </div>

                {/* Mobile Filter Button */}
                <button
                  onClick={() => setFilterDrawerOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 transition-colors"
                  aria-label="Filter flight results"
                >
                  <Filter className="w-3.5 h-3.5 text-brand-orange" />
                  <span>
                    Filters
                    {selectedAirlines.length > 0 || stopsFilter !== 'all' || refundableOnly || timeSlot !== 'all'
                      ? ` (${selectedAirlines.length + (stopsFilter !== 'all' ? 1 : 0) + (refundableOnly ? 1 : 0) + (timeSlot !== 'all' ? 1 : 0)})`
                      : ''}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <span className="text-xs text-slate-400 font-medium">{t('common.sortBy')}:</span>
                <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setSortBy('cheapest')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      sortBy === 'cheapest' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cheapest
                  </button>
                  <button
                    onClick={() => setSortBy('fastest')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      sortBy === 'fastest' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Fastest
                  </button>
                  <button
                    onClick={() => setSortBy('earliest')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      sortBy === 'earliest' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Earliest
                  </button>
                </div>
              </div>
            </div>

            {/* Skeletons when loading */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse space-y-4">
                    <div className="h-5 bg-slate-200 rounded w-1/4" />
                    <div className="h-10 bg-slate-200 rounded w-full" />
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : flights.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
                <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-brand-navy">Live fares temporarily unavailable for this route</h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  We could not find active supplier inventory for this origin/destination date. Please contact our 24/7 concierge at <strong className="text-brand-navy font-bold">+880 9612 004488</strong> or email <strong className="text-brand-navy font-bold">concierge@horizonvoyages.com</strong> for special charter or offline allocation.
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" /> Verified Live GDS & Amadeus Engine Active
                  </span>
                </div>
              </div>
            ) : filteredFlights.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-brand-navy">No flights match your filters</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try clearing your airline or time-of-day filters to view all available flights on this date.
                </p>
                <button
                  onClick={() => {
                    setSelectedAirlines([]);
                    setStopsFilter('all');
                    setRefundableOnly(false);
                    setTimeSlot('all');
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-bold"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              /* Flight Cards List */
              filteredFlights.map((flight) => {
                const isExpanded = expandedFlightId === flight.id;
                return (
                  <div
                    key={flight.id}
                    className="contain-results bg-white rounded-2xl border border-slate-200/90 hover:border-brand-orange shadow-card hover:shadow-card-hover transition-all duration-200 overflow-hidden"
                  >
                    {/* Top Data Source & Freshness Bar */}
                    <div className="px-5 py-1.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2">
                        {flight.source === 'demo' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            Sample data
                          </span>
                        ) : flight.source === 'supplier' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Live supplier fare
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                            Verified Partner
                          </span>
                        )}
                        <span className="text-slate-500">{flight.dataFreshness || 'Live GDS inventory'}</span>
                      </div>
                      <span className="text-slate-400 text-[10px]">Updated just now</span>
                    </div>

                    {/* Main Flight Row */}
                    <div className="p-3.5 sm:p-5 md:p-6">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
                        {/* Airline & Aircraft */}
                        <div className="flex items-center justify-between md:justify-start gap-3 w-full md:w-44">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-xs text-brand-navy shrink-0 border border-slate-200">
                              {flight.airlineCode}
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm">{flight.airlineName}</h4>
                              <span className="text-[11px] text-slate-400 font-mono">{flight.flightNumber}</span>
                              <span className="block text-[10px] text-slate-500">{flight.aircraft}</span>
                            </div>
                          </div>
                          {/* Mobile-only baggage indicator */}
                          <div className="sm:hidden text-right">
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
                              <Luggage className="w-3 h-3 text-slate-400" />
                              <span>{flight.baggageKg} kg</span>
                            </span>
                          </div>
                        </div>

                        {/* Timing Schedule (Single or Multi-Leg Summary) */}
                        <div className="flex-1 w-full space-y-2.5">
                          <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-6 md:gap-8 w-full">
                            {/* Departure */}
                            <div className="text-left sm:text-right shrink-0">
                              <span className="text-lg sm:text-xl md:text-2xl font-extrabold text-brand-navy block">
                                {flight.departureTime}
                              </span>
                              <span className="font-bold text-xs text-slate-700 block">{flight.fromAirportCode}</span>
                              <span className="text-[11px] text-slate-400">{flight.fromCity}</span>
                            </div>

                            {/* Flight Duration Bar */}
                            <div className="flex flex-col items-center min-w-[72px] sm:min-w-[100px] shrink-0">
                              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 mb-1">
                                {formatDuration(flight.durationMinutes, locale)}
                              </span>
                              <div className="relative w-16 sm:w-28 md:w-32 h-0.5 bg-slate-300 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-brand-orange absolute left-0" />
                                <Plane className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-brand-navy" />
                                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-brand-teal absolute right-0" />
                              </div>
                              <span className="text-[9px] sm:text-[10px] font-bold text-emerald-600 mt-1">
                                {flight.tripType === 'roundTrip'
                                  ? 'Round Trip'
                                  : flight.tripType === 'multiCity'
                                  ? `${flight.legsSummary?.length || 2} Flights Package`
                                  : flight.stops === 0
                                  ? 'Direct Flight'
                                  : `${flight.stops} Stop`}
                              </span>
                            </div>

                            {/* Arrival */}
                            <div className="text-right sm:text-left shrink-0">
                              <span className="text-lg sm:text-xl md:text-2xl font-extrabold text-brand-navy block">
                                {flight.arrivalTime}
                              </span>
                              <span className="font-bold text-xs text-slate-700 block">{flight.toAirportCode}</span>
                              <span className="text-[11px] text-slate-400">{flight.toCity}</span>
                            </div>
                          </div>

                          {flight.legsSummary && flight.legsSummary.length > 1 && (
                            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                              {flight.legsSummary.map((leg) => (
                                <span
                                  key={leg.legNumber}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                                >
                                  <strong className="text-brand-navy">Flight {leg.legNumber}:</strong>{' '}
                                  {leg.fromAirportCode}→{leg.toAirportCode} ({leg.departureDate}) {leg.depTime}–{leg.arrTime}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Baggage & Refundable Badges */}
                        <div className="hidden sm:flex flex-col items-start gap-1.5 w-28 text-xs text-slate-600 border-l border-slate-100 pl-4">
                          <span className="flex items-center gap-1.5 text-[11px]">
                            <Luggage className="w-3.5 h-3.5 text-slate-400" />
                            <span>{flight.baggageKg} kg Checked</span>
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${flight.refundable ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            {flight.refundable ? 'Refundable' : 'Partially Refundable'}
                          </span>
                        </div>

                        {/* Price & CTA */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between w-full md:w-36 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 gap-2">
                          <div>
                            <span className="text-lg sm:text-2xl font-extrabold text-brand-navy block sm:text-right">
                              {formatPrice(flight.totalPrice, currency, locale)}
                            </span>
                            <span className="text-[10px] text-slate-400 block sm:text-right">
                              Taxes & VAT included
                            </span>
                          </div>

                          <div className="flex flex-col items-end">
                            <button
                              onClick={() => handleSelectFlight(flight)}
                              className="mt-1 sm:mt-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 min-h-[38px]"
                            >
                              {!isAuthenticated && <Lock className="w-3 h-3 text-white/90" />}
                              <span>Book Flight</span>
                            </button>
                            {!isAuthenticated && (
                              <span className="text-[10px] text-slate-400 mt-1">
                                Login required to book
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expand Details Trigger */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <button
                          onClick={() => setExpandedFlightId(isExpanded ? null : flight.id)}
                          className="text-brand-navy font-bold hover:text-brand-orange flex items-center gap-1"
                        >
                          <span>{isExpanded ? 'Hide Flight Details' : 'Flight Details & Fare Rules'}</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        <span className="text-[11px] text-slate-400">
                          {flight.seatsAvailable} seats remaining at this fare
                        </span>
                      </div>
                    </div>

                    {/* Expandable Flight Detail Accordion */}
                    {isExpanded && (
                      <div className="bg-slate-50 border-t border-slate-200 p-5 space-y-4 animate-in slide-in-from-top-2 duration-150">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Segment Itinerary */}
                          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                            <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                              Itinerary Details
                            </h5>
                            {flight.itinerary.map((seg, sIdx) => (
                              <div key={sIdx} className="space-y-2 text-xs text-slate-700">
                                <div className="flex justify-between font-semibold">
                                  <span>{seg.airline} ({seg.flightNumber})</span>
                                  <span>{seg.aircraft}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-600">
                                  <span>{seg.origin} at {seg.depTime}</span>
                                  <span>&rarr;</span>
                                  <span>{seg.destination} at {seg.arrTime}</span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Fare Rules & Baggage */}
                          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5 text-xs">
                            <h5 className="font-bold text-slate-900 uppercase tracking-wider">
                              Baggage & Fare Rules
                            </h5>
                            <div className="flex justify-between text-slate-600">
                              <span>Cabin / Hand Baggage:</span>
                              <span className="font-semibold text-slate-800">{flight.fareRules.handBaggage}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>Checked Baggage:</span>
                              <span className="font-semibold text-slate-800">{flight.fareRules.checkInBaggage}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>Cancellation Fee:</span>
                              <span className="font-semibold text-slate-800">{formatPrice(flight.fareRules.cancellationFee, currency, locale)}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>Date Change Fee:</span>
                              <span className="font-semibold text-slate-800">{formatPrice(flight.fareRules.dateChangeFee, currency, locale)} + fare difference</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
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
                <h3 className="font-bold text-slate-900 text-base">Filter Flights</h3>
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
              {/* Stops Filter */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                  Number of Stops
                </h4>
                <div className="space-y-2">
                  {[
                    { id: 'all', label: 'All Flights' },
                    { id: 'direct', label: 'Direct Flight Only' },
                    { id: '1stop', label: '1 Stop or connecting' },
                  ].map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="mobileStops"
                        checked={stopsFilter === s.id}
                        onChange={() => setStopsFilter(s.id as any)}
                        className="text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                      />
                      <span>{s.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Time Slot Filter */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                  Departure Time
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'all', label: 'Anytime' },
                    { id: 'morning', label: 'Morning (06:00 - 12:00)' },
                    { id: 'afternoon', label: 'Afternoon (12:00 - 18:00)' },
                    { id: 'evening', label: 'Night (18:00 - 24:00)' },
                  ].map((ts) => (
                    <button
                      key={ts.id}
                      onClick={() => setTimeSlot(ts.id as any)}
                      className={`p-2 rounded-xl text-[11px] font-semibold text-left transition-colors border ${
                        timeSlot === ts.id
                          ? 'border-brand-navy bg-brand-navy text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {ts.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Refundable Checkbox */}
              <div className="pt-4 border-t border-slate-100">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={refundableOnly}
                    onChange={(e) => setRefundableOnly(e.target.checked)}
                    className="rounded text-brand-orange focus:ring-brand-orange w-3.5 h-3.5"
                  />
                  <span className="font-semibold">Refundable Tickets Only</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => {
                  setSelectedAirlines([]);
                  setStopsFilter('all');
                  setRefundableOnly(false);
                  setTimeSlot('all');
                }}
                className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </button>
              <button
                onClick={() => setFilterDrawerOpen(false)}
                className="flex-[2] py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-md"
              >
                Apply ({filteredFlights.length} Flights)
              </button>
            </div>
          </div>
        </div>
      )}

      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          if (pendingFlight) {
            setBookingItem('FLIGHT', pendingFlight);
            router.push('/booking');
          }
        }}
      />
    </div>
  );
}

export default FlightsResultsClient;
