'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plane,
  ArrowLeftRight,
  Calendar,
  Users,
  Search,
  ChevronDown,
  Plus,
  Minus,
  Check,
} from 'lucide-react';
import { useSearchStore, MultiCityLegState } from '@/store/searchStore';
import { useTranslation } from '@/lib/translations';
import { getTodayDateString } from '@/lib/utils';
import { triggerNativeDatePicker } from '@/lib/transport/flightHelpers';
import AirportSelectModal, { AirportOption } from './AirportSelectModal';

export function FlightSearchTab() {
  const router = useRouter();
  const { t } = useTranslation();
  const { flightSearch, setFlightSearch, swapFlightAirports } = useSearchStore();

  const [modalType, setModalType] = useState<'from' | 'to' | null>(null);
  const [passengerPopoverOpen, setPassengerPopoverOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeLegIndex, setActiveLegIndex] = useState<number>(0);

  const multiCityLegs = flightSearch.multiCityLegs || [
    { fromAirport: 'DAC', fromCity: 'Dhaka', toAirport: 'CXB', toCity: "Cox's Bazar", departureDate: getTodayDateString(0) },
    { fromAirport: 'CXB', fromCity: "Cox's Bazar", toAirport: 'CGP', toCity: 'Chattogram', departureDate: getTodayDateString(4) },
  ];

  const setMultiCityLegs = (legs: MultiCityLegState[]) => {
    setFlightSearch({ multiCityLegs: legs });
  };

  const todayMin = getTodayDateString(0);

  const getDayName = (dateStr?: string) => {
    try {
      if (!dateStr) return 'Select date';
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('en-US', { weekday: 'long' });
      }
      return '';
    } catch {
      return '';
    }
  };

  const handleSelectAirport = (airport: AirportOption) => {
    if (flightSearch.tripType === 'multiCity') {
      const updated = [...multiCityLegs];
      const currentLeg = updated[activeLegIndex];
      if (modalType === 'from') {
        if (airport.code === currentLeg.toAirport) {
          setErrorMsg('Departure and arrival airports for a flight segment cannot be identical');
          return;
        }
        updated[activeLegIndex] = { ...currentLeg, fromAirport: airport.code, fromCity: airport.city };
      } else if (modalType === 'to') {
        if (airport.code === currentLeg.fromAirport) {
          setErrorMsg('Departure and arrival airports for a flight segment cannot be identical');
          return;
        }
        updated[activeLegIndex] = { ...currentLeg, toAirport: airport.code, toCity: airport.city };
      }
      setMultiCityLegs(updated);
      setErrorMsg('');
      setModalType(null);
      return;
    }

    if (modalType === 'from') {
      if (airport.code === flightSearch.toAirport) {
        setErrorMsg('Departure and arrival airports cannot be identical');
        return;
      }
      setFlightSearch({ fromAirport: airport.code, fromCity: airport.city });
      setErrorMsg('');
    } else if (modalType === 'to') {
      if (airport.code === flightSearch.fromAirport) {
        setErrorMsg('Departure and arrival airports cannot be identical');
        return;
      }
      setFlightSearch({ toAirport: airport.code, toCity: airport.city });
      setErrorMsg('');
    }
    setModalType(null);
  };

  const totalTravelers =
    flightSearch.adults + flightSearch.children + flightSearch.infants;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (flightSearch.tripType === 'multiCity') {
      const invalidLeg = multiCityLegs.find((l) => l.fromAirport === l.toAirport);
      if (invalidLeg) {
        setErrorMsg('Each flight segment must have different origin and destination airports.');
        return;
      }
      const firstLeg = multiCityLegs[0];
      const lastLeg = multiCityLegs[multiCityLegs.length - 1];
      const queryParams = new URLSearchParams({
        tripType: 'multiCity',
        from: firstLeg.fromAirport,
        to: lastLeg.toAirport,
        fromCity: firstLeg.fromCity,
        toCity: lastLeg.toCity,
        departureDate: firstLeg.departureDate,
        legs: JSON.stringify(multiCityLegs),
        adults: flightSearch.adults.toString(),
        children: flightSearch.children.toString(),
        infants: flightSearch.infants.toString(),
        cabinClass: flightSearch.cabinClass,
      });
      router.push(`/flights?${queryParams.toString()}`);
      return;
    }

    if (flightSearch.fromAirport === flightSearch.toAirport) {
      setErrorMsg('Origin and Destination airports must be different.');
      return;
    }

    const effectiveReturnDate =
      flightSearch.tripType === 'roundTrip'
        ? flightSearch.returnDate && flightSearch.returnDate >= flightSearch.departureDate
          ? flightSearch.returnDate
          : flightSearch.departureDate
        : undefined;

    const queryParams = new URLSearchParams({
      tripType: flightSearch.tripType,
      from: flightSearch.fromAirport,
      to: flightSearch.toAirport,
      fromCity: flightSearch.fromCity,
      toCity: flightSearch.toCity,
      departureDate: flightSearch.departureDate,
      adults: flightSearch.adults.toString(),
      children: flightSearch.children.toString(),
      infants: flightSearch.infants.toString(),
      cabinClass: flightSearch.cabinClass,
    });

    if (effectiveReturnDate) {
      queryParams.set('returnDate', effectiveReturnDate);
    }

    router.push(`/flights?${queryParams.toString()}`);
  };

  const renderTravelersPopover = (extraClass = '') => (
    <div className={`relative ${extraClass}`}>
      <button
        type="button"
        onClick={() => setPassengerPopoverOpen(!passengerPopoverOpen)}
        className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-brand-orange bg-slate-50 hover:bg-white transition-all group min-h-[92px] flex flex-col justify-between"
      >
        <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider">
          {t('search.travelersClass')}
        </span>
        <div className="flex items-center justify-between mt-1">
          <div className="truncate">
            <span className="font-bold text-slate-900 text-base block group-hover:text-brand-orange">
              {totalTravelers} Traveler{totalTravelers > 1 ? 's' : ''}
            </span>
            <span className="block text-xs text-slate-500 capitalize">
              {flightSearch.cabinClass.replace('_', ' ').toLowerCase()}
            </span>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-800" />
        </div>
      </button>

      {passengerPopoverOpen && (
        <>
          <div
            className="fixed inset-0 z-30 sm:hidden bg-slate-900/30 backdrop-blur-2xs"
            onClick={() => setPassengerPopoverOpen(false)}
          />
          <div
            className="absolute right-0 left-0 sm:left-auto top-full mt-2 w-full sm:w-72 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 z-50 animate-in fade-in zoom-in-95 mx-auto"
            onMouseLeave={() => setPassengerPopoverOpen(false)}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">Adults</p>
                  <p className="text-[11px] text-slate-500">Age 12+ years</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={flightSearch.adults <= 1}
                    onClick={() => setFlightSearch({ adults: flightSearch.adults - 1 })}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center font-bold text-sm">{flightSearch.adults}</span>
                  <button
                    type="button"
                    disabled={flightSearch.adults >= 9}
                    onClick={() => setFlightSearch({ adults: flightSearch.adults + 1 })}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">Children</p>
                  <p className="text-[11px] text-slate-500">Age 2-11 years</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={flightSearch.children <= 0}
                    onClick={() => setFlightSearch({ children: flightSearch.children - 1 })}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center font-bold text-sm">{flightSearch.children}</span>
                  <button
                    type="button"
                    disabled={flightSearch.children >= 8}
                    onClick={() => setFlightSearch({ children: flightSearch.children + 1 })}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">Infants</p>
                  <p className="text-[11px] text-slate-500">Under 2 years (on lap)</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={flightSearch.infants <= 0}
                    onClick={() => setFlightSearch({ infants: flightSearch.infants - 1 })}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center font-bold text-sm">{flightSearch.infants}</span>
                  <button
                    type="button"
                    disabled={flightSearch.infants >= flightSearch.adults}
                    onClick={() => setFlightSearch({ infants: flightSearch.infants + 1 })}
                    className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-700 uppercase mb-2">Cabin Class</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setFlightSearch({ cabinClass: cls })}
                      className={`px-2 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors flex items-center justify-between ${
                        flightSearch.cabinClass === cls
                          ? 'bg-brand-navy text-white'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{cls.replace('_', ' ')}</span>
                      {flightSearch.cabinClass === cls && (
                        <Check className="w-3.5 h-3.5 text-brand-orange" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPassengerPopoverOpen(false)}
                className="w-full py-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-xl text-xs font-bold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div>
      {/* Trip Type Selector */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-6 mb-4">
        {(['oneWay', 'roundTrip', 'multiCity'] as const).map((type) => (
          <label
            key={type}
            className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-semibold text-slate-700 hover:text-brand-navy"
          >
            <input
              type="radio"
              name="tripType"
              value={type}
              checked={flightSearch.tripType === type}
              onChange={() => {
                setErrorMsg('');
                setFlightSearch({
                  tripType: type,
                  ...(type === 'roundTrip' &&
                  (!flightSearch.returnDate || flightSearch.returnDate < flightSearch.departureDate)
                    ? { returnDate: flightSearch.departureDate }
                    : {}),
                });
              }}
              className="w-4 h-4 text-brand-orange border-slate-300 focus:ring-brand-orange"
            />
            <span>
              {type === 'oneWay'
                ? t('search.oneWay')
                : type === 'roundTrip'
                ? t('search.roundTrip')
                : t('search.multiCity')}
            </span>
          </label>
        ))}
      </div>

      {errorMsg && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Main Grid */}
      <form onSubmit={handleSearch} className="space-y-4">
        {flightSearch.tripType === 'multiCity' ? (
          <div className="space-y-3">
            {multiCityLegs.map((leg, idx) => (
              <div key={idx} className="p-3 sm:p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
                  <span className="flex items-center gap-1.5">
                    <Plane className="w-3.5 h-3.5 text-brand-orange" />
                    <span>Flight {idx + 1}</span>
                  </span>
                  {multiCityLegs.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setMultiCityLegs(multiCityLegs.filter((_, i) => i !== idx))}
                      className="text-rose-600 hover:text-rose-800 text-[11px] font-semibold"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-3">
                  {/* From */}
                  <div className="lg:col-span-4 relative">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLegIndex(idx);
                        setModalType('from');
                      }}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-orange bg-white transition-all group min-h-[76px] flex flex-col justify-between"
                    >
                      <span className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                        {t('search.from')}
                      </span>
                      <div className="flex items-center justify-between mt-1">
                        <span className="font-bold text-slate-900 text-sm block group-hover:text-brand-orange">
                          {leg.fromCity}
                        </span>
                        <span className="font-mono font-extrabold text-xs text-slate-400">
                          {leg.fromAirport}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* To */}
                  <div className="lg:col-span-4 relative">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLegIndex(idx);
                        setModalType('to');
                      }}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-orange bg-white transition-all group min-h-[76px] flex flex-col justify-between"
                    >
                      <span className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                        {t('search.to')}
                      </span>
                      <div className="flex items-center justify-between mt-1">
                        <span className="font-bold text-slate-900 text-sm block group-hover:text-brand-orange">
                          {leg.toCity}
                        </span>
                        <span className="font-mono font-extrabold text-xs text-slate-400">
                          {leg.toAirport}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Leg Departure Date (Direct interactive input + showPicker on click) */}
                  <div
                    onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                    className="sm:col-span-2 lg:col-span-4 p-3 rounded-xl border border-slate-200 bg-white hover:border-brand-orange transition-all min-h-[76px] flex flex-col justify-between cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                        {t('search.departure')}
                      </span>
                      <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-orange" />
                    </div>
                    <input
                      type="date"
                      required
                      suppressHydrationWarning
                      value={leg.departureDate}
                      min={idx > 0 ? multiCityLegs[idx - 1].departureDate || todayMin : todayMin}
                      onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                      onChange={(e) => {
                        const newDate = e.target.value;
                        const updated = multiCityLegs.map((item, legI) => {
                          if (legI === idx) return { ...item, departureDate: newDate };
                          if (legI > idx && item.departureDate < newDate) {
                            return { ...item, departureDate: newDate };
                          }
                          return item;
                        });
                        setMultiCityLegs(updated);
                      }}
                      className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                      aria-label={`Flight ${idx + 1} Departure Date`}
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              {multiCityLegs.length < 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    const lastLeg = multiCityLegs[multiCityLegs.length - 1];
                    setMultiCityLegs([
                      ...multiCityLegs,
                      {
                        fromAirport: lastLeg.toAirport,
                        fromCity: lastLeg.toCity,
                        toAirport: lastLeg.toAirport === 'DAC' ? 'CXB' : 'DAC',
                        toCity: lastLeg.toAirport === 'DAC' ? "Cox's Bazar" : 'Dhaka',
                        departureDate: lastLeg.departureDate,
                      },
                    ]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-bold text-brand-navy hover:border-brand-orange hover:text-brand-orange transition-colors self-start"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Flight</span>
                </button>
              ) : (
                <div />
              )}

              <div className="w-full sm:w-64">{renderTravelersPopover()}</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-3 items-stretch">
            {/* From Selector */}
            <div className="lg:col-span-3 relative">
              <button
                type="button"
                onClick={() => setModalType('from')}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-brand-orange bg-slate-50 hover:bg-white transition-all group min-h-[92px] flex flex-col justify-between"
              >
                <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  {t('search.from')}
                </span>
                <div className="flex items-center justify-between mt-1">
                  <div>
                    <span className="font-bold text-slate-900 text-base block group-hover:text-brand-orange">
                      {flightSearch.fromCity}
                    </span>
                    <span className="text-xs text-slate-500">
                      {flightSearch.fromAirport} Airport
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-slate-400 group-hover:text-slate-800">
                    {flightSearch.fromAirport}
                  </span>
                </div>
              </button>
            </div>

            {/* Desktop Swap Button */}
            <div className="hidden lg:flex lg:col-span-1 items-center justify-center -mx-3 z-10">
              <button
                type="button"
                onClick={swapFlightAirports}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-brand-orange text-slate-600 hover:text-brand-orange shadow-sm flex items-center justify-center transition-all hover:rotate-180 duration-200"
                title="Swap Departure and Arrival"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile & Tablet Swap Button */}
            <div className="flex lg:hidden sm:col-span-2 justify-center -my-1.5 z-10 relative">
              <button
                type="button"
                onClick={swapFlightAirports}
                className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-brand-orange text-slate-600 hover:text-brand-orange shadow-md flex items-center justify-center transition-all hover:rotate-180 active:scale-95 duration-200"
                title="Swap Departure and Arrival"
                aria-label="Swap departure and arrival airports"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            {/* To Selector */}
            <div className="lg:col-span-3 relative">
              <button
                type="button"
                onClick={() => setModalType('to')}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-brand-orange bg-slate-50 hover:bg-white transition-all group min-h-[92px] flex flex-col justify-between"
              >
                <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  {t('search.to')}
                </span>
                <div className="flex items-center justify-between mt-1">
                  <div>
                    <span className="font-bold text-slate-900 text-base block group-hover:text-brand-orange">
                      {flightSearch.toCity}
                    </span>
                    <span className="text-xs text-slate-500">
                      {flightSearch.toAirport} Airport
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-slate-400 group-hover:text-slate-800">
                    {flightSearch.toAirport}
                  </span>
                </div>
              </button>
            </div>

            {/* Dates (Direct interactive date pickers with native showPicker trigger) */}
            <div
              className={`${
                flightSearch.tripType === 'roundTrip'
                  ? 'sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2'
                  : 'lg:col-span-2'
              }`}
            >
              {/* Departure Date */}
              <div
                onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-brand-orange transition-all min-h-[92px] flex flex-col justify-between cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    {t('search.departure')}
                  </span>
                  <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-orange shrink-0" />
                </div>
                <input
                  type="date"
                  required
                  suppressHydrationWarning
                  value={flightSearch.departureDate}
                  min={todayMin}
                  onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                  onChange={(e) => {
                    const nextDep = e.target.value;
                    setFlightSearch({
                      departureDate: nextDep,
                      ...(flightSearch.tripType === 'roundTrip' &&
                      flightSearch.returnDate &&
                      flightSearch.returnDate < nextDep
                        ? { returnDate: nextDep }
                        : {}),
                    });
                  }}
                  className="w-full bg-transparent font-bold text-slate-900 text-xs sm:text-sm focus:outline-none cursor-pointer"
                  aria-label="Departure Date"
                />
                <span className="text-[11px] text-slate-500 block">
                  {getDayName(flightSearch.departureDate)}
                </span>
              </div>

              {/* Return Date (if Round Trip) */}
              {flightSearch.tripType === 'roundTrip' && (
                <div
                  onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-brand-orange transition-all min-h-[92px] flex flex-col justify-between cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      {t('search.return')}
                    </span>
                    <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-orange shrink-0" />
                  </div>
                  <input
                    type="date"
                    required
                    suppressHydrationWarning
                    value={flightSearch.returnDate || flightSearch.departureDate}
                    min={flightSearch.departureDate || todayMin}
                    onClick={(e) => triggerNativeDatePicker(e.currentTarget)}
                    onChange={(e) => setFlightSearch({ returnDate: e.target.value })}
                    className="w-full bg-transparent font-bold text-slate-900 text-xs sm:text-sm focus:outline-none cursor-pointer"
                    aria-label="Return Date"
                  />
                  <span className="text-[11px] text-slate-500 block">
                    {getDayName(flightSearch.returnDate || flightSearch.departureDate)}
                  </span>
                </div>
              )}
            </div>

            {/* Travelers and Cabin Class Popover */}
            {renderTravelersPopover(
              flightSearch.tripType === 'roundTrip' ? 'sm:col-span-2 lg:col-span-2' : 'lg:col-span-3'
            )}
          </div>
        )}

        {/* Submit Search Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all duration-200 active:scale-95"
          >
            <Search className="w-4 h-4" />
            <span>{t('search.searchFlights')}</span>
          </button>
        </div>
      </form>

      {/* Airport Selection Modal */}
      <AirportSelectModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        onSelect={handleSelectAirport}
        title={
          modalType === 'from'
            ? 'Select Departure Airport'
            : 'Select Destination Airport'
        }
      />
    </div>
  );
}

export default FlightSearchTab;
