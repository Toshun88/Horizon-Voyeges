'use client';

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bus,
  MapPin,
  Clock,
  Check,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Filter,
  ArrowUpDown,
  Phone,
  MessageCircle,
  Wifi,
  Zap,
  Coffee,
  CheckCircle2,
  Info,
  Timer,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice, getTodayDateString } from '@/lib/utils';
import { useBookingStore } from '@/store/bookingStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';
import { APP_CONFIG } from '@/lib/constants';

interface BusResultsClientProps {
  initialTrips?: any[];
}

export function BusResultsClient({ initialTrips = [] }: BusResultsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, currency, locale } = useTranslation();
  const { setBookingItem, selectedSeats, toggleSeat, setSelectedSeats } = useBookingStore();
  const { user, isAuthenticated } = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const fromParam = searchParams.get('from') || searchParams.get('fromCity') || 'Dhaka';
  const toParam = searchParams.get('to') || searchParams.get('toCity') || "Cox's Bazar";
  const dateParam = searchParams.get('date') || searchParams.get('journeyDate') || getTodayDateString(0);

  const [loading, setLoading] = useState(initialTrips.length === 0);
  const [trips, setTrips] = useState<any[]>(initialTrips);
  const [expandedTripId, setExpandedTripId] = useState<string | null>(initialTrips[0]?.id || null);

  // Filters & Sorting state
  const [selectedOperator, setSelectedOperator] = useState<string>('ALL');
  const [selectedCoachType, setSelectedCoachType] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'earliest' | 'latest' | 'price_asc' | 'price_desc'>('earliest');

  // Lock expiry timer
  const [lockExpiresAt, setLockExpiresAt] = useState<Date | null>(null);
  const [lockTimeRemaining, setLockTimeRemaining] = useState<number | null>(null);
  const [lockError, setLockError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      let sid = localStorage.getItem('hv_session_id');
      if (!sid) {
        sid = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem('hv_session_id', sid);
      }
      setSessionId(sid);
    }
    // Reset selection on mount
    setSelectedSeats([]);
  }, [setSelectedSeats]);

  useEffect(() => {
    if (initialTrips.length > 0 && trips === initialTrips) {
      return;
    }
    let isMounted = true;
    setLoading(true);

    const query = new URLSearchParams({
      fromCity: fromParam,
      toCity: toParam,
      journeyDate: dateParam,
    });

    fetch(`/api/bus/search?${query.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success && data.trips) {
          startTransition(() => {
            setTrips(data.trips);
            setExpandedTripId(data.trips[0]?.id || null);
            setLoading(false);
          });
        }
      })
      .catch((err) => {
        console.error('Failed to fetch bus departures:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [fromParam, toParam, dateParam, initialTrips]);

  // Lock timer countdown
  useEffect(() => {
    if (!lockExpiresAt) {
      setLockTimeRemaining(null);
      return;
    }

    const interval = setInterval(() => {
      const remainingSeconds = Math.max(0, Math.floor((lockExpiresAt.getTime() - Date.now()) / 1000));
      setLockTimeRemaining(remainingSeconds);

      if (remainingSeconds === 0) {
        clearInterval(interval);
        setSelectedSeats([]);
        setLockExpiresAt(null);
        setLockError('Your seat hold has expired. Please reselect your preferred seats.');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockExpiresAt, setSelectedSeats]);

  // Extract unique operators from trips
  const availableOperators = useMemo(() => {
    const map = new Map<string, number>();
    trips.forEach((t) => {
      map.set(t.operator, (map.get(t.operator) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [trips]);

  // Filtered and sorted trips
  const filteredTrips = useMemo(() => {
    return trips
      .filter((trip) => {
        if (selectedOperator !== 'ALL' && trip.operator !== selectedOperator) {
          return false;
        }
        if (selectedCoachType !== 'ALL') {
          const ct = trip.coachType.toLowerCase();
          if (selectedCoachType === 'sleeper' && !ct.includes('sleep')) return false;
          if (
            selectedCoachType === 'luxury_ac' &&
            !(
              ct.includes('scania') ||
              ct.includes('volvo') ||
              ct.includes('hyundai') ||
              ct.includes('multi-axle') ||
              ct.includes('business')
            )
          ) {
            return false;
          }
          if (selectedCoachType === 'ac' && !ct.includes('ac')) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.fareBDT - b.fareBDT;
        if (sortBy === 'price_desc') return b.fareBDT - a.fareBDT;
        if (sortBy === 'earliest') return a.departureTime.localeCompare(b.departureTime);
        if (sortBy === 'latest') return b.departureTime.localeCompare(a.departureTime);
        return 0;
      });
  }, [trips, selectedOperator, selectedCoachType, sortBy]);

  const activeTrip =
    filteredTrips.find((tr) => tr.id === expandedTripId) ||
    filteredTrips[0] ||
    trips.find((tr) => tr.id === expandedTripId) ||
    trips[0];

  const totalFare = activeTrip ? selectedSeats.length * activeTrip.fareBDT : 0;

  const handleSelectTrip = (tripId: string) => {
    setExpandedTripId(tripId);
    setSelectedSeats([]);
    setLockExpiresAt(null);
    setLockError(null);

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        const el = document.getElementById('seat-map-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  };

  const handleSeatClick = async (seatNumber: string) => {
    setLockError(null);

    if (!isAuthenticated) {
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'BUS',
            productTitle: `${activeTrip?.operator || activeTrip?.operatorName || 'Bus'} (${fromParam} -> ${toParam})`,
            itemId: activeTrip?.id,
            itemPayload: {
              trip: activeTrip,
              seatNumber,
              seats: [seatNumber],
              totalPrice: activeTrip?.fareBDT || activeTrip?.fare || 1000,
              fromCity: fromParam,
              toCity: toParam,
              journeyDate: dateParam,
            },
            priceShownBDT: activeTrip?.fareBDT || activeTrip?.fare || 1000,
            returnUrl: '/bus',
          }),
        });
      } catch (e) {
        console.error('Failed to create bus booking intent:', e);
      }
      setAuthModalOpen(true);
      return;
    }

    const isAlreadySelected = selectedSeats.includes(seatNumber);

    if (!isAlreadySelected && selectedSeats.length >= 4) {
      setLockError('Maximum 4 seats can be reserved per booking under BRTA rules.');
      return;
    }

    const nextSelected = isAlreadySelected
      ? selectedSeats.filter((s) => s !== seatNumber)
      : [...selectedSeats, seatNumber];

    // Optimistically update selected seats in store
    setSelectedSeats(nextSelected);

    if (!activeTrip) return;

    const sid =
      sessionId ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('hv_session_id') || 'sess_bus'
        : 'sess_bus');

    try {
      const res = await fetch('/api/bus/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: activeTrip.id,
          seatNumbers: nextSelected,
          sessionId: sid,
        }),
      });
      const data = await res.json();
      if (res.status === 401 || data.code === 'AUTH_REQUIRED') {
        setSelectedSeats(selectedSeats);
        setAuthModalOpen(true);
        return;
      }
      if (data.success) {
        if (data.lockExpiry) {
          setLockExpiresAt(new Date(data.lockExpiry));
        } else if (nextSelected.length === 0) {
          setLockExpiresAt(null);
        }
      } else {
        // Revert selection if rejected with error
        setSelectedSeats(selectedSeats);
        setLockError(data.message || 'Seat could not be held.');
      }
    } catch (err) {
      console.error('Lock API error:', err);
    }
  };

  const handleProceedToBooking = () => {
    if (selectedSeats.length === 0 || !activeTrip) return;
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setBookingItem('BUS', {
      trip: activeTrip,
      seats: selectedSeats,
      totalPrice: totalFare,
      journeyDate: dateParam,
      fromCity: fromParam,
      toCity: toParam,
      departureTime: activeTrip.departureTime,
      boardingPoint: activeTrip.boardingPoint,
      droppingPoint: activeTrip.droppingPoint,
    });
    router.push('/booking');
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-28 lg:pb-20">
      {/* Top Header Bar */}
      <div className="bg-brand-navy text-white py-5 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-orange/20 border border-brand-orange/30 flex items-center justify-center shrink-0">
              <Bus className="w-5 h-5 text-brand-orange" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg sm:text-xl text-white">
                  {fromParam} &rarr; {toParam} Bus Tickets
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 text-emerald-400 border border-white/15">
                  BRTA Licensed Network
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Journey Date: <strong className="text-white">{dateParam}</strong> &bull; Real-time Seat Reservation & Instant Confirmation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => router.push('/#search')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/20 text-white flex items-center justify-center gap-1.5 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Modify Route</span>
            </button>
            <a
              href={APP_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all shadow-sm"
              title="Need assistance? WhatsApp concierges are active"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp Concierge</span>
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Brand Filter Badges Strip */}
        {availableOperators.length > 0 && (
          <div className="mb-6 bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-brand-orange" />
                Filter by Real Operator Brand:
              </span>
              <span className="text-[11px] text-slate-400">
                {availableOperators.length} Active Bus Brands
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              <button
                onClick={() => setSelectedOperator('ALL')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedOperator === 'ALL'
                    ? 'bg-brand-navy text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Brands ({trips.length})
              </button>

              {availableOperators.map(([opName, count]) => (
                <button
                  key={opName}
                  onClick={() => setSelectedOperator(opName)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    selectedOperator === opName
                      ? 'bg-brand-orange text-white shadow-sm'
                      : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{opName}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      selectedOperator === opName ? 'bg-black/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Coach Class & Sorting Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-white rounded-2xl px-4 py-3 border border-slate-200/80 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Coach Class:</span>
            {[
              { id: 'ALL', label: 'All Classes' },
              { id: 'sleeper', label: 'Sleepers 🛏️' },
              { id: 'luxury_ac', label: 'Multi-Axle / Luxury AC' },
              { id: 'ac', label: 'Executive AC' },
            ].map((cls) => (
              <button
                key={cls.id}
                onClick={() => setSelectedCoachType(cls.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  selectedCoachType === cls.id
                    ? 'bg-brand-teal text-white font-bold shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cls.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500">Sort:</span>
            <select
              aria-label="Sort bus trips"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-brand-orange"
            >
              <option value="earliest">Earliest Departure</option>
              <option value="latest">Latest Departure</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Departures List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-800">
                Available Departures ({filteredTrips.length})
              </h2>
              {selectedOperator !== 'ALL' && (
                <button
                  onClick={() => setSelectedOperator('ALL')}
                  className="text-xs text-brand-orange font-semibold hover:underline"
                >
                  Clear Brand Filter
                </button>
              )}
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse h-44 shadow-sm"
                  />
                ))}
              </div>
            ) : filteredTrips.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4 shadow-sm">
                <Clock className="w-12 h-12 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-brand-navy">
                  No bus departures match the selected filter
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Try clearing the brand or coach filters, or contact our 24/7 terminal desk at{' '}
                  <strong className="text-brand-navy font-bold">{APP_CONFIG.hotline}</strong> or message
                  our WhatsApp concierge at{' '}
                  <a
                    href={APP_CONFIG.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 font-bold underline"
                  >
                    {APP_CONFIG.whatsappNumber}
                  </a>{' '}
                  for manual counter booking.
                </p>
                <button
                  onClick={() => {
                    setSelectedOperator('ALL');
                    setSelectedCoachType('ALL');
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-bold"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              filteredTrips.map((trip) => {
                const isSelected = expandedTripId === trip.id;
                const isSleeper = trip.coachType.toLowerCase().includes('sleep');

                return (
                  <div
                    key={trip.id}
                    className={`contain-results bg-white rounded-2xl border transition-all duration-200 overflow-hidden shadow-card ${
                      isSelected
                        ? 'border-brand-orange ring-2 ring-brand-orange/40 shadow-lg'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="p-5">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 flex-1">
                          {/* Provenance & Freshness Badge */}
                          <div className="flex flex-wrap items-center gap-2">
                            {trip.source === 'demo' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                Sample data
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Official BRTA Verified Schedule</span>
                              </span>
                            )}
                            {isSleeper && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                Sleeper Berth
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">
                              {trip.lastVerifiedAt ? 'Verified today' : 'Updated today'}
                            </span>
                          </div>

                          {/* Operator Name & Coach Type */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <h3 className="font-extrabold text-brand-navy text-lg">{trip.operator}</h3>
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {trip.coachType}
                            </span>
                          </div>

                          {/* Departure & Arrival Times */}
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-brand-orange" />
                              <span>
                                Departs: <strong className="text-slate-900">{trip.departureTime}</strong>
                              </span>
                            </span>
                            {trip.arrivalTime && (
                              <span>
                                Arrives: <strong className="text-slate-900">{trip.arrivalTime}</strong>
                              </span>
                            )}
                            <span className="text-emerald-700 font-semibold">
                              {trip.availableSeatsCount} seats available
                            </span>
                          </div>

                          {/* Boarding and Dropping points */}
                          <div className="text-xs text-slate-500 space-y-0.5 pt-1">
                            <p className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Boarding: <strong className="text-slate-700">{trip.boardingPoint}</strong></span>
                            </p>
                            {trip.droppingPoint && (
                              <p className="flex items-center gap-1.5 pl-5 text-[11px] text-slate-400">
                                <span>Dropping: {trip.droppingPoint}</span>
                              </p>
                            )}
                          </div>

                          {/* Coach Amenities */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 text-[10px] text-slate-500 font-medium">
                            <span className="px-2 py-0.5 rounded bg-slate-50 border border-slate-100 flex items-center gap-1">
                              ❄️ AC
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-50 border border-slate-100 flex items-center gap-1">
                              ⚡ USB Plug
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-50 border border-slate-100 flex items-center gap-1">
                              💧 Water
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-50 border border-slate-100 flex items-center gap-1">
                              🛡️ GPS Tracking
                            </span>
                          </div>
                        </div>

                        {/* Price & View Seats Button */}
                        <div className="text-right w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 shrink-0">
                          <div>
                            <span className="text-2xl font-black text-brand-navy">
                              {formatPrice(trip.fareBDT, currency, locale)}
                            </span>
                            <span className="text-[10px] text-slate-400 block">per seat &bull; inclusive vat</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectTrip(trip.id)}
                            className={`mt-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-brand-navy text-white shadow-brand-navy/20'
                                : 'bg-brand-orange hover:bg-brand-orange-hover text-white shadow-amber-500/20'
                            }`}
                          >
                            <span>{isSelected ? 'Selecting Seats' : 'View Seats'}</span>
                            {isSelected ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Inline Responsive Seat Map on Mobile screens (< lg) */}
                    {isSelected && (
                      <div className="lg:hidden border-t border-slate-200 bg-slate-50/70 p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-brand-navy">
                            Select Seats for {trip.operator}
                          </span>
                          <span className="text-[11px] font-bold text-brand-orange bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            {selectedSeats.length}/4 Selected
                          </span>
                        </div>

                        {/* Driver Cabin */}
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold uppercase px-1">
                          <span>Front Entry Door</span>
                          <span className="px-2 py-0.5 rounded bg-slate-200 font-bold text-[10px] text-slate-700">
                            Driver Cabin 🛞
                          </span>
                        </div>

                        {/* Mobile Seat Grid */}
                        <div className="space-y-2 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
                          {trip.seatRows.map((row: any) => (
                            <div key={row.rowNumber} className="flex items-center justify-between">
                              {/* Left pair */}
                              <div className="flex gap-2">
                                {row.seats.slice(0, 2).map((seat: any) => {
                                  const isSeatSelected = selectedSeats.includes(seat.seatNumber);
                                  const isBooked = seat.status === 'BOOKED';
                                  const isLockedByOther = seat.status === 'LOCKED' && !isSeatSelected;
                                  const isSeatDisabled = isBooked || isLockedByOther;
                                  const isLadies = seat.genderRestriction === 'FEMALE_ONLY';

                                  return (
                                    <button
                                      key={seat.seatNumber}
                                      type="button"
                                      disabled={isSeatDisabled}
                                      onClick={() => handleSeatClick(seat.seatNumber)}
                                      className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center relative ${
                                        isSeatDisabled
                                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                          : isSeatSelected
                                          ? 'bg-brand-orange text-white shadow-md ring-2 ring-brand-orange ring-offset-1 scale-105'
                                          : isLadies
                                          ? 'bg-purple-50 border border-purple-300 text-purple-800'
                                          : 'bg-white border border-slate-300 text-slate-700 hover:border-brand-orange'
                                      }`}
                                      title={isLadies ? 'Ladies Reserved Seat' : `Seat ${seat.seatNumber}`}
                                    >
                                      {seat.seatNumber}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="w-5 text-center text-[10px] font-mono text-slate-300">
                                {row.rowNumber}
                              </div>

                              {/* Right pair */}
                              <div className="flex gap-2">
                                {row.seats.slice(2, 4).map((seat: any) => {
                                  const isSeatSelected = selectedSeats.includes(seat.seatNumber);
                                  const isBooked = seat.status === 'BOOKED';
                                  const isLockedByOther = seat.status === 'LOCKED' && !isSeatSelected;
                                  const isSeatDisabled = isBooked || isLockedByOther;
                                  const isLadies = seat.genderRestriction === 'FEMALE_ONLY';

                                  return (
                                    <button
                                      key={seat.seatNumber}
                                      type="button"
                                      disabled={isSeatDisabled}
                                      onClick={() => handleSeatClick(seat.seatNumber)}
                                      className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center relative ${
                                        isSeatDisabled
                                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                          : isSeatSelected
                                          ? 'bg-brand-orange text-white shadow-md ring-2 ring-brand-orange ring-offset-1 scale-105'
                                          : isLadies
                                          ? 'bg-purple-50 border border-purple-300 text-purple-800'
                                          : 'bg-white border border-slate-300 text-slate-700 hover:border-brand-orange'
                                      }`}
                                      title={isLadies ? 'Ladies Reserved Seat' : `Seat ${seat.seatNumber}`}
                                    >
                                      {seat.seatNumber}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Mobile Total & Proceed Action */}
                        <div className="flex items-center justify-between pt-1">
                          <div>
                            <span className="text-[11px] text-slate-500 block">
                              {selectedSeats.length > 0 ? `Seats: ${selectedSeats.join(', ')}` : 'No seats chosen'}
                            </span>
                            <span className="text-lg font-black text-brand-navy">
                              {formatPrice(totalFare, currency, locale)}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={selectedSeats.length === 0}
                            onClick={handleProceedToBooking}
                            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 ${
                              selectedSeats.length > 0
                                ? 'bg-brand-orange hover:bg-brand-orange-hover text-white'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            Proceed to Booking &rarr;
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Interactive Seat Map Grid */}
          <div id="seat-map-section" className="lg:col-span-5 sticky top-24 scroll-mt-24">
            {activeTrip ? (
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-float space-y-6">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-brand-navy text-base">
                      Interactive Seat Map
                    </h3>
                    <span className="text-xs font-bold text-brand-teal px-2.5 py-1 rounded-full bg-teal-50 border border-teal-100">
                      {activeTrip.operator}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select your preferred seats. Purple seats are reserved for female passengers.
                  </p>
                </div>

                {/* Seat Hold Countdown Banner */}
                {lockTimeRemaining !== null && lockTimeRemaining > 0 && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex items-center justify-between text-xs text-amber-900 animate-pulse">
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4 text-amber-600" />
                      <span>Seats held exclusively for:</span>
                    </div>
                    <span className="font-mono font-extrabold text-sm text-brand-orange">
                      {formatTimer(lockTimeRemaining)}
                    </span>
                  </div>
                )}

                {/* Lock Error Alert */}
                {lockError && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{lockError}</span>
                  </div>
                )}

                {/* Seat Legend */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded bg-white border border-slate-300" />
                    <span>Available</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded bg-brand-orange border border-brand-orange text-white" />
                    <span>Selected</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded bg-purple-100 border border-purple-300" />
                    <span>Ladies</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded bg-slate-300" />
                    <span>Booked</span>
                  </div>
                </div>

                {/* Bus Driver & Steering Indicator */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
                  <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-200 text-xs text-slate-400">
                    <span className="font-semibold uppercase tracking-wider text-[10px]">
                      Front &bull; Entry Door
                    </span>
                    <span className="px-2.5 py-1 rounded bg-slate-200 font-bold text-[10px] text-slate-700">
                      Driver Cabin 🛞
                    </span>
                  </div>

                  {/* Seat Rows Grid */}
                  <div className="space-y-3">
                    {activeTrip.seatRows.map((row: any) => (
                      <div key={row.rowNumber} className="flex items-center justify-between">
                        {/* Left pair */}
                        <div className="flex gap-2">
                          {row.seats.slice(0, 2).map((seat: any) => {
                            const isSelected = selectedSeats.includes(seat.seatNumber);
                            const isBooked = seat.status === 'BOOKED';
                            const isLockedByOther = seat.status === 'LOCKED' && !isSelected;
                            const isDisabled = isBooked || isLockedByOther;
                            const isLadies = seat.genderRestriction === 'FEMALE_ONLY';

                            return (
                              <button
                                key={seat.seatNumber}
                                type="button"
                                disabled={isDisabled}
                                onClick={() => handleSeatClick(seat.seatNumber)}
                                className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center relative ${
                                  isDisabled
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-brand-orange text-white shadow-md scale-105 ring-2 ring-brand-orange ring-offset-1'
                                    : isLadies
                                    ? 'bg-purple-50 border border-purple-300 text-purple-800 hover:border-purple-400'
                                    : 'bg-white border border-slate-300 text-slate-700 hover:border-brand-orange hover:shadow-sm'
                                }`}
                                title={
                                  isDisabled
                                    ? isBooked
                                      ? `Seat ${seat.seatNumber} - Already Booked`
                                      : `Seat ${seat.seatNumber} - Held by another customer`
                                    : isLadies
                                    ? 'Ladies Reserved Seat'
                                    : `Seat ${seat.seatNumber}`
                                }
                              >
                                {seat.seatNumber}
                              </button>
                            );
                          })}
                        </div>

                        {/* Aisle Spacer */}
                        <div className="w-6 text-center text-[10px] font-mono text-slate-300">
                          {row.rowNumber}
                        </div>

                        {/* Right pair */}
                        <div className="flex gap-2">
                          {row.seats.slice(2, 4).map((seat: any) => {
                            const isSelected = selectedSeats.includes(seat.seatNumber);
                            const isBooked = seat.status === 'BOOKED';
                            const isLockedByOther = seat.status === 'LOCKED' && !isSelected;
                            const isDisabled = isBooked || isLockedByOther;
                            const isLadies = seat.genderRestriction === 'FEMALE_ONLY';

                            return (
                              <button
                                key={seat.seatNumber}
                                type="button"
                                disabled={isDisabled}
                                onClick={() => handleSeatClick(seat.seatNumber)}
                                className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center relative ${
                                  isDisabled
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-brand-orange text-white shadow-md scale-105 ring-2 ring-brand-orange ring-offset-1'
                                    : isLadies
                                    ? 'bg-purple-50 border border-purple-300 text-purple-800 hover:border-purple-400'
                                    : 'bg-white border border-slate-300 text-slate-700 hover:border-brand-orange hover:shadow-sm'
                                }`}
                                title={
                                  isDisabled
                                    ? isBooked
                                      ? `Seat ${seat.seatNumber} - Already Booked`
                                      : `Seat ${seat.seatNumber} - Held by another customer`
                                    : isLadies
                                    ? 'Ladies Reserved Seat'
                                    : `Seat ${seat.seatNumber}`
                                }
                              >
                                {seat.seatNumber}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selection Summary */}
                <div className="space-y-3 pt-2">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Selected Seats:</span>
                    <span className="font-bold text-slate-900">
                      {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None selected'}
                    </span>
                  </div>

                  <div className="flex justify-between font-extrabold text-brand-navy text-lg pt-2 border-t border-slate-100">
                    <span>Total Amount:</span>
                    <span className="text-xl text-brand-orange font-black">
                      {formatPrice(totalFare, currency, locale)}
                    </span>
                  </div>

                  <button
                    disabled={selectedSeats.length === 0}
                    onClick={handleProceedToBooking}
                    className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-40 disabled:hover:bg-brand-orange text-white font-bold text-sm shadow-lg shadow-amber-500/25 transition-all active:scale-95"
                  >
                    {selectedSeats.length === 0
                      ? 'Select at least 1 seat'
                      : `Proceed to Passenger Details (${selectedSeats.length} Seats)`}
                  </button>

                  <div className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-brand-teal" />
                    <span>Instant Digital E-Ticket & SMS Confirmation</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center text-slate-400">
                <Bus className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-semibold">Select a departure to view the bus seat map.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Booking Action Bar (visible when seats are selected on small devices) */}
      {selectedSeats.length > 0 && activeTrip && (
        <div className="fixed lg:hidden bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 shadow-2xl pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
          <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-brand-navy">
                  {selectedSeats.length} Seat{selectedSeats.length > 1 ? 's' : ''} ({selectedSeats.join(', ')})
                </span>
                <span className="text-[10px] text-slate-400">&bull; {activeTrip.operator}</span>
              </div>
              <div className="text-base font-extrabold text-brand-orange">
                {formatPrice(totalFare, currency, locale)}
              </div>
            </div>
            <button
              onClick={handleProceedToBooking}
              className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all"
            >
              Proceed to Book &rarr;
            </button>
          </div>
        </div>
      )}

      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          if (selectedSeats.length > 0 && activeTrip) {
            handleProceedToBooking();
          }
        }}
      />
    </div>
  );
}

export default BusResultsClient;
