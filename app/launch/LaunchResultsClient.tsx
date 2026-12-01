'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Ship,
  MapPin,
  Clock,
  ShieldCheck,
  RotateCcw,
  Anchor,
  CheckCircle2,
  AlertTriangle,
  LifeBuoy,
  Bed,
  Users,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Lock,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice, getTodayDateString } from '@/lib/utils';
import { useBookingStore } from '@/store/bookingStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';
import { APP_CONFIG } from '@/lib/constants';

interface LaunchResultsClientProps {
  initialVoyages?: any[];
}

export function LaunchResultsClient({ initialVoyages = [] }: LaunchResultsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, currency, locale } = useTranslation();
  const { setBookingItem } = useBookingStore();
  const { user, isAuthenticated } = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingVoyage, setPendingVoyage] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();

  const fromParam = searchParams.get('from') || searchParams.get('fromCity') || 'Dhaka';
  const toParam = searchParams.get('to') || searchParams.get('toCity') || 'Barishal';
  const dateParam = searchParams.get('date') || searchParams.get('journeyDate') || getTodayDateString(0);

  const [loading, setLoading] = useState(initialVoyages.length === 0);
  const [voyages, setVoyages] = useState<any[]>(initialVoyages);
  const [selectedCabinMap, setSelectedCabinMap] = useState<Record<string, { cabinType: string; fare: number; count: number }>>({});

  useEffect(() => {
    if (initialVoyages.length > 0 && voyages === initialVoyages) return;

    let isMounted = true;
    setLoading(true);

    const query = new URLSearchParams({
      from: fromParam,
      to: toParam,
      date: dateParam,
    });

    fetch(`/api/launch/search?${query.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success && data.voyages) {
          startTransition(() => {
            setVoyages(data.voyages);
            setLoading(false);
          });
        }
      })
      .catch((err) => {
        console.error('Failed to fetch launch voyages:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [fromParam, toParam, dateParam, initialVoyages]);

  const handleSelectCabin = (voyageId: string, cabinType: string, fare: number) => {
    setSelectedCabinMap((prev) => {
      const current = prev[voyageId];
      if (current && current.cabinType === cabinType) {
        // Increment count up to 2
        const nextCount = current.count >= 2 ? 1 : current.count + 1;
        return {
          ...prev,
          [voyageId]: { cabinType, fare, count: nextCount },
        };
      }
      return {
        ...prev,
        [voyageId]: { cabinType, fare, count: 1 },
      };
    });
  };

  const handleProceedToBooking = async (voyage: any) => {
    const selected = selectedCabinMap[voyage.id];
    if (!selected) return;

    if (!isAuthenticated) {
      setPendingVoyage(voyage);
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'LAUNCH',
            productTitle: `${voyage.vesselName || 'Launch'} (${fromParam} -> ${toParam})`,
            itemId: voyage.id,
            itemPayload: {
              trip: voyage,
              cabinClass: selected.cabinType,
              cabinCount: selected.count,
              totalPrice: selected.fare * selected.count,
              fromCity: fromParam,
              toCity: toParam,
              journeyDate: dateParam,
            },
            priceShownBDT: selected.fare * selected.count,
            returnUrl: '/launch',
          }),
        });
      } catch (e) {
        console.error('Failed to create launch booking intent:', e);
      }
      setAuthModalOpen(true);
      return;
    }

    setBookingItem('LAUNCH', {
      trip: voyage,
      cabinClass: selected.cabinType,
      cabinCount: selected.count,
      totalPrice: selected.fare * selected.count,
      journeyDate: dateParam,
      fromCity: fromParam,
      toCity: toParam,
      departureTime: voyage.departureTime,
      boardingPoint: voyage.boardingPoint,
    });

    router.push('/booking');
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-24">
      {/* Top Bar */}
      <div className="bg-brand-navy text-white py-5 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center shrink-0">
              <Ship className="w-5 h-5 text-brand-teal" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg sm:text-xl text-white">
                  {fromParam} &rarr; {toParam} Launch Cabins & River Cruisers
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 text-emerald-400 border border-white/15">
                  BIWTA Authorized Vessel Fleet
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Voyage Date: <strong className="text-white">{dateParam}</strong> &bull; Sadarghat River Port Direct Terminal Boarding
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => router.push('/#search')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/20 text-white flex items-center justify-center gap-1.5 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Modify Voyage</span>
            </button>
            <a
              href={APP_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp Concierge</span>
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* River Safety & Weather Warning Banner */}
        <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-teal-900 shadow-sm">
          <div className="flex items-start gap-3">
            <LifeBuoy className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <strong className="block font-bold text-teal-950">
                BIWTA Inland Waterways River Safety Assurance
              </strong>
              <p className="text-teal-800 leading-relaxed">
                All listed river cruisers are registered with BIWTA and equipped with marine radar, GPS AIS tracking, and 100% SOLAS life jackets. In case of cautionary river port weather signals, 100% fare is refunded without cancellation deduction.
              </p>
            </div>
          </div>
          <span className="shrink-0 px-3 py-1 rounded-full bg-teal-100 font-bold text-[11px] text-brand-teal border border-teal-200 self-start sm:self-center">
            River Port Signal: CLEAR
          </span>
        </div>

        {/* Voyages List */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-800">
            Available Overnight River Sailings ({voyages.length})
          </h2>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200 animate-pulse h-52 shadow-sm" />
              ))}
            </div>
          ) : voyages.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
              <Ship className="w-12 h-12 text-brand-teal mx-auto" />
              <h3 className="text-lg font-bold text-brand-navy">No scheduled sailings for this date</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Launch sailings between these river ports may be seasonal or fully chartered. Please message our Sadarghat terminal concierge on WhatsApp at <strong className="text-brand-navy">{APP_CONFIG.whatsappNumber}</strong> for manual counter cabins.
              </p>
            </div>
          ) : (
            voyages.map((voyage) => {
              const selectedCabin = selectedCabinMap[voyage.id];

              return (
                <div
                  key={voyage.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:border-slate-300 transition-all"
                >
                  {/* Vessel Header */}
                  <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>BIWTA Certified Vessel</span>
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {voyage.vesselRegistration}
                          </span>
                        </div>
                        <h3 className="text-xl font-black text-brand-navy">{voyage.vesselName}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Operated by: <strong>{voyage.operator}</strong> &bull; {voyage.boardingPoint}
                        </p>
                      </div>

                      <div className="flex items-center gap-6 text-right">
                        <div>
                          <span className="text-xs text-slate-400 block">Departs Sadarghat</span>
                          <span className="text-lg font-black text-brand-navy">{voyage.departureTime}</span>
                        </div>
                        <div className="text-slate-300">&rarr;</div>
                        <div>
                          <span className="text-xs text-slate-400 block">Arrives {voyage.toCity}</span>
                          <span className="text-lg font-black text-brand-navy">{voyage.arrivalTime}</span>
                        </div>
                        <div className="pl-4 border-l border-slate-200">
                          <span className="text-[10px] text-slate-400 block">Fares starting from</span>
                          <span className="text-xl font-black text-brand-teal">
                            {formatPrice(voyage.startingFareBDT, currency, locale)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Amenities and Safety Equipment */}
                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-200/60 text-[11px] text-slate-600">
                      <span className="font-bold text-slate-700">Safety & Amenities:</span>
                      {voyage.amenities.map((amenity: string) => (
                        <span key={amenity} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 font-medium">
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Cabin Classes Selection */}
                  <div className="p-6 space-y-4">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Select Your Preferred Cabin / Suite
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {voyage.cabinClasses.map((cabin: any) => {
                        const isChosen = selectedCabin?.cabinType === cabin.type;

                        return (
                          <div
                            key={cabin.type}
                            onClick={() => handleSelectCabin(voyage.id, cabin.type, cabin.fareBDT)}
                            className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                              isChosen
                                ? 'border-brand-teal ring-2 ring-brand-teal/40 bg-teal-50/30 shadow-sm'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <span className="font-bold text-sm text-brand-navy">{cabin.type}</span>
                              <Bed className={`w-4 h-4 ${isChosen ? 'text-brand-teal' : 'text-slate-400'}`} />
                            </div>
                            <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              <span>Capacity: {cabin.capacity} Person(s)</span>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between pt-2 border-t border-slate-100">
                              <span className="text-base font-extrabold text-brand-teal">
                                {formatPrice(cabin.fareBDT, currency, locale)}
                              </span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isChosen ? 'bg-brand-teal text-white' : 'bg-slate-100 text-slate-600'}`}>
                                {isChosen ? `${selectedCabin.count} Selected` : 'Select'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Booking Action Strip */}
                    {selectedCabin && (
                      <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="text-xs text-slate-700">
                          <span>Selected: <strong>{selectedCabin.count}x {selectedCabin.cabinType}</strong></span>
                          <span className="mx-2">&bull;</span>
                          <span>Total: <strong className="text-brand-teal text-base">{formatPrice(selectedCabin.fare * selectedCabin.count, currency, locale)}</strong></span>
                        </div>

                        <button
                          onClick={() => handleProceedToBooking(voyage)}
                          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-brand-teal hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-700/20 active:scale-95 transition-all"
                        >
                          Proceed to Reserve Cabin &rarr;
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          if (pendingVoyage) {
            handleProceedToBooking(pendingVoyage);
          }
        }}
      />
    </div>
  );
}

export default LaunchResultsClient;
