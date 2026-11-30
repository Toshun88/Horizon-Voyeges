'use client';

import React, { useState, useEffect } from 'react';
import { PlannerFormInput } from '@/lib/ai-planner/schemas';
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  Wallet,
  Plane,
  Building2,
  Utensils,
  Accessibility,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { getTodayDateString } from '@/lib/utils';

interface QuickIntakeFormProps {
  onSubmit: (input: PlannerFormInput) => void;
  isLoading?: boolean;
  initialDestination?: string;
  initialDurationDays?: number;
  onSuggestDestinationClick?: () => void;
}

const QUICK_DESTINATIONS = [
  "Cox's Bazar",
  'Sylhet & Sreemangal',
  'Sajek Valley',
  'Dubai',
  'Bangkok & Phuket',
  'Makkah & Madinah (Umrah)',
];

export function QuickIntakeForm({
  onSubmit,
  isLoading,
  initialDestination = '',
  initialDurationDays = 3,
  onSuggestDestinationClick,
}: QuickIntakeFormProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [destination, setDestination] = useState(initialDestination || "Cox's Bazar");
  const [startDate, setStartDate] = useState(() => getTodayDateString(3));
  const [durationDays, setDurationDays] = useState(initialDurationDays || 3);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [budgetMaxBDT, setBudgetMaxBDT] = useState(35000);
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  const [tripType, setTripType] = useState<PlannerFormInput['tripType']>('leisure');
  const [pace, setPace] = useState<PlannerFormInput['pace']>('moderate');
  const [preferredTransport, setPreferredTransport] =
    useState<PlannerFormInput['preferredTransport']>('any');
  const [hotelStarLevel, setHotelStarLevel] =
    useState<PlannerFormInput['hotelStarLevel']>('any');
  const [dietaryNeeds, setDietaryNeeds] = useState('Halal food');
  const [accessibilityNeeds, setAccessibilityNeeds] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['beach', 'seafood']);

  useEffect(() => {
    if (initialDestination) {
      setDestination(initialDestination);
    }
  }, [initialDestination]);

  const popularInterests = [
    { id: 'beach', label: isBn ? 'সৈকত' : 'Beach' },
    { id: 'nature', label: isBn ? 'পাহাড় ও চা বাগান' : 'Hills & Nature' },
    { id: 'heritage', label: isBn ? 'ঐতিহ্য' : 'Heritage' },
    { id: 'seafood', label: isBn ? 'স্থানীয় খাবার' : 'Local Food' },
    { id: 'photography', label: isBn ? 'ফটোগ্রাফি' : 'Photography' },
    { id: 'adventure', label: isBn ? 'অ্যাডভেঞ্চার' : 'Adventure' },
  ];

  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      destination: destination.trim() || "Cox's Bazar",
      origin: 'Dhaka',
      startDate: startDate || getTodayDateString(3),
      durationDays,
      travelers: { adults, children, infants: 0 },
      budgetMinBDT: Math.round(budgetMaxBDT * 0.4),
      budgetMaxBDT,
      tripType,
      pace,
      interests: selectedInterests,
      preferredTransport,
      hotelStarLevel,
      dietaryNeeds,
      accessibilityNeeds,
      currency: 'BDT',
      language: isBn ? 'bn' : 'en',
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5"
    >
      {/* Clean Header */}
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base sm:text-lg font-black text-brand-navy flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brand-orange" />
          <span>{isBn ? 'আপনার ট্রিপের তথ্য দিন' : 'Tell Us About Your Trip'}</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isBn
            ? 'গন্তব্য, দিন ও বাজেট বাছাই করুন — এআই মুহূর্তেই পুরো রুটিন ও ভাড়া সাজিয়ে দেবে।'
            : 'Pick your destination, days, and budget — we will build your day-by-day plan with real prices.'}
        </p>
      </div>

      {/* 1. Destination + Quick Picks */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="planner-destination"
            className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-brand-orange" />
            <span>{isBn ? 'কোথায় যেতে চান?' : 'Where do you want to go?'}</span>
          </label>
          {onSuggestDestinationClick && (
            <button
              type="button"
              onClick={onSuggestDestinationClick}
              className="text-[11px] font-bold text-brand-orange hover:underline cursor-pointer"
            >
              ✨ {isBn ? 'গন্তব্য সাজেশন দেখুন' : 'Not sure? Suggest one'}
            </button>
          )}
        </div>

        <input
          id="planner-destination"
          type="text"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="e.g. Cox's Bazar, Sylhet, Sajek, Dubai, Bangkok"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
          required
        />

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {QUICK_DESTINATIONS.map((place) => {
            const active = destination.toLowerCase() === place.toLowerCase();
            return (
              <button
                key={place}
                type="button"
                onClick={() => {
                  setDestination(place);
                  if (place.includes('Umrah')) {
                    setTripType('hajj_umrah');
                    setDurationDays(10);
                    setBudgetMaxBDT(140000);
                  } else if (place === 'Dubai' || place.includes('Bangkok')) {
                    setBudgetMaxBDT(85000);
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-brand-navy text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {place.replace(' (Umrah)', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Trip Length & Start Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-teal" />
            <span>{isBn ? 'কত দিনের ট্রিপ?' : 'How many days?'}</span>
          </label>
          <div className="flex items-center gap-1.5">
            {[2, 3, 4, 5, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurationDays(d)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  durationDays === d
                    ? 'bg-brand-navy text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="planner-start-date"
            className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-brand-orange" />
            <span>{isBn ? 'শুরুর তারিখ' : 'Start Date'}</span>
          </label>
          <input
            id="planner-start-date"
            type="date"
            value={startDate}
            min={getTodayDateString(0)}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:border-brand-navy"
          />
        </div>
      </div>

      {/* 3. Travelers (Adults & Children) */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-indigo-500" />
          <span>{isBn ? 'ভ্রমণকারী সংখ্যা' : 'Who is traveling?'}</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
            <span className="font-semibold text-slate-700">
              {adults} {isBn ? 'প্রাপ্তবয়স্ক' : `Adult${adults > 1 ? 's' : ''}`}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrease adult travelers"
                onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-brand-navy flex items-center justify-center font-bold cursor-pointer"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Increase adult travelers"
                onClick={() => setAdults((prev) => Math.min(8, prev + 1))}
                className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-brand-navy flex items-center justify-center font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
            <span className="font-semibold text-slate-700">
              {children} {isBn ? 'শিশু' : `Child${children === 1 ? '' : 'ren'}`}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrease child travelers"
                onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-brand-navy flex items-center justify-center font-bold cursor-pointer"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Increase child travelers"
                onClick={() => setChildren((prev) => Math.min(6, prev + 1))}
                className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-brand-navy flex items-center justify-center font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Budget Slider + Quick Presets */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <label
            htmlFor="planner-budget-slider"
            className="text-slate-700 flex items-center gap-1.5"
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isBn ? 'আনুমানিক মোট বাজেট' : 'Target Total Budget'}</span>
          </label>
          <span className="text-brand-navy font-black text-sm">
            ৳{budgetMaxBDT.toLocaleString()}
          </span>
        </div>
        <input
          id="planner-budget-slider"
          aria-label="Budget Ceiling in BDT"
          type="range"
          min="10000"
          max="200000"
          step="5000"
          value={budgetMaxBDT}
          onChange={(e) => setBudgetMaxBDT(Number(e.target.value))}
          className="w-full accent-brand-navy cursor-pointer"
        />
        <div className="flex items-center justify-between gap-2">
          {[
            { label: isBn ? 'সাশ্রয়ী (৳২০k)' : 'Budget (৳20k)', val: 20000 },
            { label: isBn ? 'স্বাচ্ছন্দ্য (৳৪৫k)' : 'Comfort (৳45k)', val: 45000 },
            { label: isBn ? 'লাক্সারি (৳১০০k)' : 'Luxury (৳100k)', val: 100000 },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              onClick={() => setBudgetMaxBDT(preset.val)}
              className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                budgetMaxBDT === preset.val
                  ? 'border-brand-navy bg-brand-navy/5 text-brand-navy'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible Optional Preferences */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowMoreOptions((prev) => !prev)}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-600 hover:text-brand-navy py-1 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand-teal" />
            <span>
              {isBn
                ? 'অতিরিক্ত পছন্দ (পরিবহন, হোটেল, খাবার)'
                : 'More Preferences (Transport, Hotel, Style — Optional)'}
            </span>
          </span>
          {showMoreOptions ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {showMoreOptions && (
          <div className="pt-4 space-y-4 animate-in fade-in">
            {/* Trip Type & Pace */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="planner-trip-type" className="text-xs font-bold text-slate-700">
                  {isBn ? 'ভ্রমণের ধরন' : 'Trip Style'}
                </label>
                <select
                  id="planner-trip-type"
                  value={tripType}
                  onChange={(e) => setTripType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
                >
                  <option value="leisure">Leisure & Relax</option>
                  <option value="family">Family Holiday</option>
                  <option value="honeymoon">Romantic / Couple</option>
                  <option value="adventure">Adventure & Nature</option>
                  <option value="hajj_umrah">Umrah & Spiritual</option>
                  <option value="business">Business</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="planner-pace" className="text-xs font-bold text-slate-700">
                  {isBn ? 'ভ্রমণের গতি' : 'Pace'}
                </label>
                <select
                  id="planner-pace"
                  value={pace}
                  onChange={(e) => setPace(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
                >
                  <option value="relaxed">Relaxed (Unhurried)</option>
                  <option value="moderate">Balanced</option>
                  <option value="fast_paced">Packed Sightseeing</option>
                </select>
              </div>
            </div>

            {/* Transport & Hotel Star Level */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="planner-transport"
                  className="text-xs font-bold text-slate-700 flex items-center gap-1"
                >
                  <Plane className="w-3.5 h-3.5 text-brand-orange" />
                  <span>{isBn ? 'পরিবহন' : 'Transport'}</span>
                </label>
                <select
                  id="planner-transport"
                  value={preferredTransport}
                  onChange={(e) => setPreferredTransport(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
                >
                  <option value="any">Best Value (Any)</option>
                  <option value="flight">Flight</option>
                  <option value="train">Train</option>
                  <option value="bus">AC Bus</option>
                  <option value="launch">Launch / Ship</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="planner-hotel-stars"
                  className="text-xs font-bold text-slate-700 flex items-center gap-1"
                >
                  <Building2 className="w-3.5 h-3.5 text-brand-teal" />
                  <span>{isBn ? 'হোটেল মান' : 'Hotel Level'}</span>
                </label>
                <select
                  id="planner-hotel-stars"
                  value={hotelStarLevel}
                  onChange={(e) => setHotelStarLevel(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
                >
                  <option value="any">Any Comfortable</option>
                  <option value="3_star">3-Star Budget</option>
                  <option value="4_star">4-Star Comfort</option>
                  <option value="5_star">5-Star Luxury</option>
                </select>
              </div>
            </div>

            {/* Interests */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {isBn ? 'পছন্দের কার্যক্রম' : 'Interests'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {popularInterests.map((item) => {
                  const isSelected = selectedInterests.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInterest(item.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                        isSelected
                          ? 'bg-brand-navy text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 text-brand-orange" />}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dietary & Accessibility */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="planner-dietary"
                  className="text-xs font-bold text-slate-700 flex items-center gap-1"
                >
                  <Utensils className="w-3.5 h-3.5 text-rose-500" />
                  <span>{isBn ? 'খাবার' : 'Food Preference'}</span>
                </label>
                <input
                  id="planner-dietary"
                  type="text"
                  value={dietaryNeeds}
                  onChange={(e) => setDietaryNeeds(e.target.value)}
                  placeholder="e.g. Halal food, Vegetarian"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="planner-accessibility"
                  className="text-xs font-bold text-slate-700 flex items-center gap-1"
                >
                  <Accessibility className="w-3.5 h-3.5 text-blue-500" />
                  <span>{isBn ? 'বিশেষ প্রয়োজন' : 'Accessibility'}</span>
                </label>
                <input
                  id="planner-accessibility"
                  type="text"
                  value={accessibilityNeeds}
                  onChange={(e) => setAccessibilityNeeds(e.target.value)}
                  placeholder="e.g. Senior friendly, Less walking"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Primary Submit CTA */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#0B2545] via-[#134074] to-brand-navy hover:opacity-95 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[48px]"
      >
        <Sparkles className="w-4 h-4 text-brand-orange fill-current" />
        <span>
          {isLoading
            ? isBn
              ? 'আপনার ট্রিপ প্ল্যান তৈরি হচ্ছে...'
              : 'Creating Your Trip Plan...'
            : isBn
            ? 'আমার ট্রিপ প্ল্যান তৈরি করুন'
            : 'Create My Trip Plan'}
        </span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}

export default QuickIntakeForm;
