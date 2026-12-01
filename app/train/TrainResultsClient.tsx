'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Train,
  MapPin,
  Clock,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Calendar,
  User,
  CreditCard,
  X,
  FileText,
  MessageCircle,
  Lock,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice, getTodayDateString } from '@/lib/utils';
import { APP_CONFIG } from '@/lib/constants';
import { useAuthStore } from '@/store/authStore';
import { useBookingStore } from '@/store/bookingStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';
import { TrainSeatSelectorModal } from './TrainSeatSelectorModal';

interface TrainResultsClientProps {
  initialTrains?: any[];
}

export function TrainResultsClient({ initialTrains = [] }: TrainResultsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, currency, locale } = useTranslation();
  const [isPending, startTransition] = useTransition();

  const fromParam = searchParams.get('from') || searchParams.get('fromStation') || 'Dhaka (Kamalapur)';
  const toParam = searchParams.get('to') || searchParams.get('toStation') || 'Chattogram';
  const dateParam = searchParams.get('date') || searchParams.get('journeyDate') || getTodayDateString(0);

  const [loading, setLoading] = useState(initialTrains.length === 0);
  const [trains, setTrains] = useState<any[]>(initialTrains);
  const [expandedStopsId, setExpandedStopsId] = useState<string | null>(null);

  const { user, isAuthenticated } = useAuthStore();
  const { setBookingItem, setTravelers, setContact } = useBookingStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Assisted Booking Modal State
  const [assistedModalTrain, setAssistedModalTrain] = useState<any | null>(null);
  const [seatModalTrain, setSeatModalTrain] = useState<any | null>(null);
  const [seatModalClass, setSeatModalClass] = useState<string | undefined>(undefined);
  const [selectedClass, setSelectedClass] = useState<string>('Snigdha');
  const [passengerCount, setPassengerCount] = useState<number>(1);
  const [passengers, setPassengers] = useState<Array<{ name: string; nid: string }>>([
    { name: '', nid: '' },
  ]);
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [submittingAssisted, setSubmittingAssisted] = useState(false);
  const [assistedSuccess, setAssistedSuccess] = useState<any | null>(null);
  const [assistedError, setAssistedError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTrains.length > 0 && trains === initialTrains) return;

    let isMounted = true;
    setLoading(true);

    const query = new URLSearchParams({
      from: fromParam,
      to: toParam,
      date: dateParam,
    });

    fetch(`/api/train/search?${query.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success && data.trains) {
          startTransition(() => {
            setTrains(data.trains);
            setLoading(false);
          });
        }
      })
      .catch((err) => {
        console.error('Failed to fetch train timetables:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [fromParam, toParam, dateParam, initialTrains]);

  const toggleStops = (trainId: string) => {
    setExpandedStopsId((prev) => (prev === trainId ? null : trainId));
  };

  const openAssistedModal = async (train: any, defaultClass?: string) => {
    if (!isAuthenticated) {
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'TRAIN',
            productTitle: `${train.name} (${train.trainNumber})`,
            itemId: train.id,
            itemPayload: { train, fromParam, toParam, dateParam },
            priceShownBDT: train.classes[0]?.fareBDT || 500,
            returnUrl: '/train',
          }),
        });
      } catch (e) {
        console.error('Failed to create train intent:', e);
      }
      setPendingAction(() => () => openAssistedModal(train, defaultClass));
      setAuthModalOpen(true);
      return;
    }

    setAssistedModalTrain(train);
    setSelectedClass(defaultClass || train.classes[0]?.className || 'Snigdha');
    setPassengerCount(1);
    setPassengers([{ name: '', nid: '' }]);
    setAssistedSuccess(null);
    setAssistedError(null);
  };

  const handleSelectSeat = async (train: any, preferredClass?: string) => {
    const matchedCls = preferredClass
      ? train.classes.find((c: any) => c.classCode === preferredClass || c.className === preferredClass)
      : train.classes[0];
    if (!isAuthenticated) {
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'TRAIN',
            productTitle: `${train.name} (${train.trainNumber})`,
            itemId: train.id,
            itemPayload: { train, fromParam, toParam, dateParam, preferredClass },
            priceShownBDT: matchedCls?.totalPriceBDT || train.classes[0]?.totalPriceBDT || 500,
            returnUrl: '/train',
          }),
        });
      } catch (e) {
        console.error('Failed to create train intent:', e);
      }
      setPendingAction(() => () => {
        setSeatModalClass(preferredClass);
        setSeatModalTrain(train);
      });
      setAuthModalOpen(true);
      return;
    }

    setSeatModalClass(preferredClass);
    setSeatModalTrain(train);
  };

  const handlePassengerCountChange = (count: number) => {
    setPassengerCount(count);
    const updated = [...passengers];
    while (updated.length < count) {
      updated.push({ name: '', nid: '' });
    }
    setPassengers(updated.slice(0, count));
  };

  const handlePassengerFieldChange = (index: number, field: 'name' | 'nid', val: string) => {
    const updated = [...passengers];
    updated[index] = { ...updated[index], [field]: val };
    setPassengers(updated);
  };

  const handleSubmitAssisted = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assistedModalTrain) return;

    // Validate fields
    for (let i = 0; i < passengers.length; i++) {
      if (!passengers[i].name.trim() || !passengers[i].nid.trim()) {
        setAssistedError(`Please provide full name and NID number for passenger #${i + 1}`);
        return;
      }
    }
    if (!contactPhone.trim() || !contactEmail.trim()) {
      setAssistedError('Please provide contact phone and email address.');
      return;
    }

    setSubmittingAssisted(true);
    setAssistedError(null);

    const classInfo =
      assistedModalTrain.classes.find(
        (c: any) => c.className === selectedClass || c.classCode === selectedClass
      ) || assistedModalTrain.classes[0];
    const ticketFarePerPerson =
      classInfo?.fareBDT || Math.max(0, (classInfo?.totalPriceBDT || 500) - 20);
    const ticketFareBDT = ticketFarePerPerson * passengerCount;
    const serviceFeeBDT = 20 * passengerCount;
    const totalPrice = ticketFareBDT;

    const passengerSnapshots = passengers.map((p) => ({
      name: p.name.trim(),
      nidNumber: p.nid.trim(),
    }));

    const validTravelers = passengers.map((p) => {
      const parts = p.name.trim().split(/\s+/);
      return {
        title: 'MR' as const,
        firstName: parts[0] || 'Traveler',
        lastName: parts.slice(1).join(' ') || '',
        dateOfBirth: '1995-01-01',
        gender: 'MALE' as const,
        nationality: 'Bangladeshi',
        idType: 'NID' as const,
        nidNumber: p.nid.trim(),
      };
    });

    setBookingItem('TRAIN', {
      trainNumber: assistedModalTrain.trainNumber,
      trainName: assistedModalTrain.name,
      fromStation: fromParam,
      toStation: toParam,
      journeyDate: dateParam,
      seatClass: selectedClass,
      coachClass: selectedClass,
      passengerCount,
      fareBDT: ticketFarePerPerson,
      serviceFeeBDT,
      totalPrice,
      isAssisted: true,
      passengers: passengerSnapshots,
    });

    setTravelers(validTravelers);
    setContact({
      name: passengers[0]?.name.trim() || user?.name || '',
      email: contactEmail.trim() || user?.email || '',
      phone: contactPhone.trim() || user?.phone || '',
    });

    setAssistedModalTrain(null);
    setSubmittingAssisted(false);
    router.push('/booking');
  };

  const bookingMode = trains[0]?.bookingMode || 'assisted';

  return (
    <div className="bg-brand-bg min-h-screen pb-24">
      {/* Top Header Bar */}
      <div className="bg-brand-navy text-white py-5 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-orange/20 border border-brand-orange/30 flex items-center justify-center shrink-0">
              <Train className="w-5 h-5 text-brand-orange" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg sm:text-xl text-white">
                  {fromParam} &rarr; {toParam} Intercity Trains
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 text-emerald-400 border border-white/15">
                  Official BR Timetable
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Journey Date: <strong className="text-white">{dateParam}</strong> &bull; Verified Stoppage Schedules & Fares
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
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp Concierge</span>
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Booking Mode Explanation Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 shadow-sm">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <strong className="block font-bold text-amber-950">
                {bookingMode === 'assisted'
                  ? 'Official Concierge Assisted Booking Mode Active'
                  : bookingMode === 'deeplink'
                  ? 'Official Bangladesh Railway Direct Portal Link Mode'
                  : 'Direct Automated Railway Booking Mode'}
              </strong>
              <p className="text-amber-900 leading-relaxed">
                Tickets are issued by Bangladesh Railway through its official channel. Our concierge desk assists you with NID submission, booking queue handling, and instant e-ticket issuance to your phone and email.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-200/80 text-amber-900">
              Max 4 Tickets / NID
            </span>
          </div>
        </div>

        {/* Trains List */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-800">
            Available Intercity Trains ({trains.length})
          </h2>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200 animate-pulse h-48 shadow-sm" />
              ))}
            </div>
          ) : trains.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
              <Train className="w-12 h-12 text-brand-navy mx-auto" />
              <h3 className="text-lg font-bold text-brand-navy">No direct intercity train connects this pair of stations</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Bangladesh Railway may operate connecting trains through Dhaka (Kamalapur) or Joydebpur Junction. Please message our Railway Concierge on WhatsApp at <strong className="text-brand-navy">{APP_CONFIG.whatsappNumber}</strong> for assistance.
              </p>
            </div>
          ) : (
            trains.map((train) => {
              const areStopsExpanded = expandedStopsId === train.id;

              return (
                <div
                  key={train.id}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:border-slate-300 transition-all"
                >
                  <div className="p-4 sm:p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      {/* Train Info Column */}
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700">
                            Train No. {train.trainNumber}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Official BR Timetable</span>
                          </span>
                          {train.isRunningOnDate ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                              Runs on {dateParam}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700">
                              Off-Day ({train.offDay})
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="text-xl font-black text-brand-navy">
                            {train.name} <span className="text-sm font-normal text-slate-500">({train.nameBn})</span>
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Route: {train.fromStation} &rarr; {train.toStation} &bull; Zone: {train.zone} Railway
                          </p>
                        </div>

                        {/* Times and Halts */}
                        <div className="flex items-center gap-6 text-xs text-slate-700 pt-1">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Departure</span>
                            <span className="text-base font-black text-slate-900">{train.departureTime}</span>
                            <span className="text-[11px] text-slate-500 block">{train.fromStation}</span>
                          </div>
                          <div className="text-center px-2">
                            <span className="text-[10px] font-mono text-slate-400 block">
                              {Math.floor(train.durationMinutes / 60)}h {train.durationMinutes % 60}m
                            </span>
                            <div className="w-16 h-0.5 bg-slate-200 relative my-1 mx-auto">
                              <div className="w-1.5 h-1.5 rounded-full bg-brand-orange absolute -top-0.5 left-1/2 -translate-x-1/2" />
                            </div>
                            <span className="text-[10px] text-slate-400 block">{train.totalDistanceKm} KM</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Arrival</span>
                            <span className="text-base font-black text-slate-900">{train.arrivalTime}</span>
                            <span className="text-[11px] text-slate-500 block">{train.toStation}</span>
                          </div>
                        </div>

                        <button
                          onClick={() => toggleStops(train.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand-orange hover:underline pt-2"
                        >
                          <span>{areStopsExpanded ? 'Hide Route Stoppages' : 'View Intermediate Stoppages & Halts'}</span>
                          {areStopsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {/* Classes & Action Column */}
                      <div className="space-y-3 lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                          Official Seat Classes & Fares
                        </span>

                        <div className="space-y-2">
                          {train.classes.map((cls: any) => (
                            <div
                              key={cls.className}
                              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                            >
                              <div>
                                <strong className="text-slate-900 block">{cls.className}</strong>
                                <span className="text-[10px] text-slate-400">incl. ৳20 Service Fee</span>
                              </div>
                              <div className="text-right flex items-center gap-2">
                                <span className="font-extrabold text-brand-navy">
                                  {formatPrice(cls.totalPriceBDT, currency, locale)}
                                </span>
                                <button
                                  onClick={() => handleSelectSeat(train, cls.classCode || cls.className)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                >
                                  {!isAuthenticated && <Lock className="w-2.5 h-2.5" />}
                                  <span>Select Seat</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          <button
                            onClick={() => handleSelectSeat(train)}
                            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-700/20 transition-all active:scale-98"
                          >
                            {!isAuthenticated ? <Lock className="w-3.5 h-3.5" /> : <Train className="w-3.5 h-3.5" />}
                            <span>Select Seats & Reserve</span>
                          </button>

                          <button
                            onClick={() => openAssistedModal(train)}
                            className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                          >
                            <span>Request Concierge Booking</span>
                          </button>

                          <div className="text-center pt-1">
                            <Link
                              href={`/train/${train.trainNumber}`}
                              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline inline-flex items-center gap-1"
                            >
                              View Complete Schedule & Rake Formation &rarr;
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Stoppages Accordion */}
                    {areStopsExpanded && (
                      <div className="mt-6 pt-6 border-t border-slate-100 bg-slate-50 -mx-6 -mb-6 p-6">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                          <span>Official Route Stoppages ({train.name} No. {train.trainNumber})</span>
                        </h4>

                        <div className="overflow-x-auto no-scrollbar">
                          <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden bg-white">
                            <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                              <tr>
                                <th className="p-2.5">#</th>
                                <th className="p-2.5">Station Name</th>
                                <th className="p-2.5">Code</th>
                                <th className="p-2.5">Arrival</th>
                                <th className="p-2.5">Departure</th>
                                <th className="p-2.5">Halt</th>
                                <th className="p-2.5">Distance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {train.stoppages.map((stop: any) => (
                                <tr key={stop.sequence} className="hover:bg-slate-50">
                                  <td className="p-2.5 font-mono text-slate-400">{stop.sequence}</td>
                                  <td className="p-2.5 font-bold text-slate-900">
                                    {stop.stationName} <span className="text-[11px] text-slate-500 font-normal">({stop.stationNameBn})</span>
                                  </td>
                                  <td className="p-2.5 font-mono text-brand-navy font-semibold">{stop.stationCode}</td>
                                  <td className="p-2.5">{stop.arrivalTime}</td>
                                  <td className="p-2.5">{stop.departureTime}</td>
                                  <td className="p-2.5 font-mono text-slate-500">{stop.haltMinutes}m</td>
                                  <td className="p-2.5 font-mono text-slate-500">{stop.distanceKm} KM</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Assisted Booking Modal */}
      {assistedModalTrain && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative my-8">
            <button
              onClick={() => setAssistedModalTrain(null)}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center absolute right-5 top-5 transition-all"
            >
              <X className="w-4 h-4" />
            </button>

            {assistedSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-extrabold text-brand-navy">Assisted Booking Request Placed!</h3>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-700 max-w-md mx-auto space-y-1">
                  <p>Tracking Reference: <strong className="font-mono text-brand-orange text-sm">{assistedSuccess.requestId}</strong></p>
                  <p>Train: <strong>{assistedModalTrain.name} ({assistedModalTrain.trainNumber})</strong></p>
                  <p>Date: <strong>{dateParam}</strong> &bull; Class: <strong>{selectedClass}</strong></p>
                  <p>Total Fare & Concierge Fee: <strong className="text-emerald-700">{formatPrice(assistedSuccess.totalAmountBDT, currency, locale)}</strong></p>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Our ticketing staff will process the booking via the official Bangladesh Railway portal. Your issued e-ticket and PNR will be dispatched to your phone and email.
                </p>
                <button
                  onClick={() => setAssistedModalTrain(null)}
                  className="px-6 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-bold"
                >
                  Close Window
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitAssisted} className="space-y-5">
                <div>
                  <span className="text-xs font-bold text-brand-orange uppercase tracking-wider block mb-1">
                    Railway Concierge Desk
                  </span>
                  <h3 className="text-xl font-black text-brand-navy">
                    Assisted Booking for {assistedModalTrain.name} ({assistedModalTrain.trainNumber})
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {fromParam} &rarr; {toParam} on <strong>{dateParam}</strong>
                  </p>
                </div>

                {assistedError && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{assistedError}</span>
                  </div>
                )}

                {/* Seat Class & Passenger Count */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Select Seat Class</label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
                    >
                      {assistedModalTrain.classes.map((cls: any) => (
                        <option key={cls.className} value={cls.className}>
                          {cls.className} ({formatPrice(cls.totalPriceBDT, currency, locale)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Number of Passengers (Max 4)</label>
                    <select
                      value={passengerCount}
                      onChange={(e) => handlePassengerCountChange(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} Passenger{n > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Passenger NID Entries */}
                <div className="space-y-3">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Passenger National ID (NID) Details
                  </label>

                  {passengers.map((p, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                          Passenger #{idx + 1} Name (As per NID)
                        </span>
                        <input
                          type="text"
                          required
                          value={p.name}
                          onChange={(e) => handlePassengerFieldChange(idx, 'name', e.target.value)}
                          placeholder="e.g. Mahbubur Rahman"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                          NID / Birth Certificate Number
                        </span>
                        <input
                          type="text"
                          required
                          value={p.nid}
                          onChange={(e) => handlePassengerFieldChange(idx, 'nid', e.target.value)}
                          placeholder="10 or 17 digit NID"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold font-mono"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Contact Information */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Mobile Number (SMS)</label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+8801819123456"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Email (E-Ticket Delivery)</label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="traveler@gmail.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                    />
                  </div>
                </div>

                {/* Pricing Summary */}
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs space-y-1.5 text-amber-950">
                  {(() => {
                    const chosen = assistedModalTrain.classes.find(
                      (c: any) => c.className === selectedClass || c.classCode === selectedClass
                    );
                    const basePerTicket =
                      chosen?.fareBDT || Math.max(0, (chosen?.totalPriceBDT || 500) - 20);
                    const baseTotal = basePerTicket * passengerCount;
                    const serviceTotal = 20 * passengerCount;
                    return (
                      <>
                        <div className="flex justify-between">
                          <span>Train Ticket Fare ({passengerCount}x):</span>
                          <span className="font-bold">
                            {formatPrice(baseTotal, currency, locale)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Train Service Fee (৳20/ticket):</span>
                          <span className="font-bold">{formatPrice(serviceTotal, currency, locale)}</span>
                        </div>
                        <div className="flex justify-between font-extrabold text-sm pt-2 border-t border-amber-200 text-brand-navy">
                          <span>Total Amount Payable:</span>
                          <span className="text-brand-orange text-base font-black">
                            {formatPrice(baseTotal + serviceTotal, currency, locale)}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="pt-2 space-y-3">
                  <button
                    type="submit"
                    disabled={submittingAssisted}
                    className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {submittingAssisted
                        ? 'Preparing Checkout...'
                        : (() => {
                            const chosen = assistedModalTrain.classes.find(
                              (c: any) => c.className === selectedClass || c.classCode === selectedClass
                            );
                            const basePerTicket =
                              chosen?.fareBDT || Math.max(0, (chosen?.totalPriceBDT || 500) - 20);
                            return `Proceed to Payment (${formatPrice(
                              basePerTicket * passengerCount + 20 * passengerCount,
                              currency,
                              locale
                            )}) →`;
                          })()}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500 text-center">
                    <Lock className="w-3.5 h-3.5 text-brand-orange" />
                    <span>Pay with bKash, Nagad, Rocket, Upay, Cards, or Pay at Office</span>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Interactive Segment Seat Selector & Allocation Modal */}
      {seatModalTrain && (
        <TrainSeatSelectorModal
          isOpen={!!seatModalTrain}
          onClose={() => {
            setSeatModalTrain(null);
            setSeatModalClass(undefined);
          }}
          train={seatModalTrain}
          fromStationCode={seatModalTrain.fromStationCode}
          toStationCode={seatModalTrain.toStationCode}
          journeyDate={dateParam}
          initialClassCode={seatModalClass}
        />
      )}

      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
      />
    </div>
  );
}

export default TrainResultsClient;
