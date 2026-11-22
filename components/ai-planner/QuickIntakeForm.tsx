'use client';

import React, { useState } from 'react';
import { PlannerFormInput } from '@/lib/ai-planner/schemas';
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Compass,
  Heart,
  Plane,
  Building2,
  Utensils,
  Accessibility,
  ArrowRight,
  Check,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface QuickIntakeFormProps {
  onSubmit: (input: PlannerFormInput) => void;
  isLoading?: boolean;
  initialDestination?: string;
  initialDurationDays?: number;
  onSuggestDestinationClick?: () => void;
}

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
  const [durationDays, setDurationDays] = useState(initialDurationDays);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [budgetMaxBDT, setBudgetMaxBDT] = useState(35000);
  const [tripType, setTripType] = useState<any>('leisure');
  const [pace, setPace] = useState<any>('moderate');
  const [preferredTransport, setPreferredTransport] = useState<any>('any');
  const [hotelStarLevel, setHotelStarLevel] = useState<any>('any');
  const [dietaryNeeds, setDietaryNeeds] = useState('Halal dining');
  const [accessibilityNeeds, setAccessibilityNeeds] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['beach', 'seafood']);

  const popularInterests = [
    { id: 'beach', label: isBn ? 'সৈকত' : 'Beach & Coast' },
    { id: 'nature', label: isBn ? 'চা বাগান ও পাহাড়' : 'Hills & Nature' },
    { id: 'heritage', label: isBn ? 'ঐতিহ্য ও প্রত্নতত্ত্ব' : 'Heritage' },
    { id: 'seafood', label: isBn ? 'তাজা সামুদ্রিক খাবার' : 'Seafood' },
    { id: 'photography', label: isBn ? 'ফটোগ্রাফি' : 'Photography' },
    { id: 'adventure', label: isBn ? 'ট্রেকিং ও অ্যাডভেঞ্চার' : 'Adventure' },
  ];

  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      destination: destination || "Cox's Bazar",
      origin: 'Dhaka',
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
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
      <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-black text-brand-navy flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-orange" />
            <span>{isBn ? 'সহজ ট্রিপ প্ল্যানিং ফর্ম' : 'Quick Trip Planner Form'}</span>
          </h3>
          <p className="text-xs text-slate-500">
            {isBn ? 'আপনার পছন্দগুলো নির্বাচন করুন, বাকিটা এআই সাজিয়ে দেবে।' : 'Customize your parameters for an instant grounded plan.'}
          </p>
        </div>
      </div>

      {/* Destination Field with "Suggest One" shortcut */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="planner-destination" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-orange" />
            <span>{isBn ? 'গন্তব্য বা স্থান' : 'Destination'}</span>
          </label>
          {onSuggestDestinationClick && (
            <button
              type="button"
              onClick={onSuggestDestinationClick}
              className="text-[11px] font-bold text-brand-orange hover:underline cursor-pointer"
            >
              ✨ {isBn ? 'একটি স্থান প্রস্তাব করুন' : 'Suggest me one'}
            </button>
          )}
        </div>
        <input
          id="planner-destination"
          type="text"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="e.g. Cox's Bazar, Sylhet, Sajek, Bangkok, Dubai"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
          required
        />
      </div>

      {/* Duration and Travelers Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-teal" />
            <span>{isBn ? 'ভ্রমণের দিনসংখ্যা' : 'Trip Length (Days)'}</span>
          </label>
          <div className="flex items-center gap-2">
            {[2, 3, 4, 5, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurationDays(d)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  durationDays === d
                    ? 'bg-brand-navy text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d} {isBn ? 'দিন' : 'Days'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-500" />
            <span>{isBn ? 'ভ্রমণকারী' : 'Travelers'}</span>
          </label>
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
            <span className="font-semibold text-slate-600">{adults} Adult{adults > 1 ? 's' : ''}</span>
            <div className="flex items-center gap-1 ml-auto">
              <button
                type="button"
                aria-label="Decrease adult travelers"
                onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center font-bold"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase adult travelers"
                onClick={() => setAdults((prev) => Math.min(8, prev + 1))}
                className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center font-bold"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <label htmlFor="planner-budget-slider" className="text-slate-700 flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isBn ? 'সর্বোচ্চ বাজেট (BDT)' : 'Budget Ceiling (BDT)'}</span>
          </label>
          <span className="text-brand-navy font-black text-sm">৳{budgetMaxBDT.toLocaleString()}</span>
        </div>
        <input
          id="planner-budget-slider"
          aria-label="Budget Ceiling in BDT"
          type="range"
          min="8000"
          max="150000"
          step="2000"
          value={budgetMaxBDT}
          onChange={(e) => setBudgetMaxBDT(Number(e.target.value))}
          className="w-full accent-brand-navy cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>৳8,000 (Budget)</span>
          <span>৳50,000 (Comfort)</span>
          <span>৳1,50,000+ (Luxury)</span>
        </div>
      </div>

      {/* Trip Type & Pace */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="planner-trip-type" className="text-xs font-bold text-slate-700">{isBn ? 'ভ্রমণের ধরন' : 'Trip Type'}</label>
          <select
            id="planner-trip-type"
            value={tripType}
            onChange={(e) => setTripType(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
          >
            <option value="leisure">Leisure & Relax</option>
            <option value="family">Family Holiday</option>
            <option value="honeymoon">Romantic Honeymoon</option>
            <option value="adventure">Adventure & Trekking</option>
            <option value="hajj_umrah">Umrah & Spiritual</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="planner-pace" className="text-xs font-bold text-slate-700">{isBn ? 'গতির ধরন' : 'Pace'}</label>
          <select
            id="planner-pace"
            value={pace}
            onChange={(e) => setPace(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
          >
            <option value="relaxed">Relaxed & Leisurely</option>
            <option value="moderate">Moderate & Balanced</option>
            <option value="fast_paced">Fast-Paced Sightseeing</option>
          </select>
        </div>
      </div>

      {/* Transport & Star Level Preferences */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="planner-transport" className="text-xs font-bold text-slate-700 flex items-center gap-1">
            <Plane className="w-3.5 h-3.5 text-brand-orange" />
            <span>{isBn ? 'পছন্দের পরিবহন' : 'Preferred Transport'}</span>
          </label>
          <select
            id="planner-transport"
            value={preferredTransport}
            onChange={(e) => setPreferredTransport(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
          >
            <option value="any">Any / Best Value</option>
            <option value="flight">Flight Preferred</option>
            <option value="train">Train (Scenic)</option>
            <option value="bus">AC Bus (Economical)</option>
            <option value="launch">River Vessel / Launch</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="planner-hotel-stars" className="text-xs font-bold text-slate-700 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-brand-teal" />
            <span>{isBn ? 'হোটেল মান' : 'Hotel Star Level'}</span>
          </label>
          <select
            id="planner-hotel-stars"
            value={hotelStarLevel}
            onChange={(e) => setHotelStarLevel(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
          >
            <option value="any">Any Comfortable Option</option>
            <option value="3_star">3-Star Standard</option>
            <option value="4_star">4-Star Premium</option>
            <option value="5_star">5-Star Luxury Resort</option>
          </select>
        </div>
      </div>

      {/* Interests Chips */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-700 block">
          {isBn ? 'বিশেষ আকর্ষণসমূহ' : 'Special Interests & Vibes'}
        </label>
        <div className="flex flex-wrap gap-2">
          {popularInterests.map((item) => {
            const isSelected = selectedInterests.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleInterest(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-brand-navy text-white shadow-xs'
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

      {/* Dietary & Accessibility Notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="planner-dietary" className="text-xs font-bold text-slate-700 flex items-center gap-1">
            <Utensils className="w-3.5 h-3.5 text-rose-500" />
            <span>{isBn ? 'খাবারের পছন্দ' : 'Dietary Needs'}</span>
          </label>
          <input
            id="planner-dietary"
            type="text"
            value={dietaryNeeds}
            onChange={(e) => setDietaryNeeds(e.target.value)}
            placeholder="e.g. Halal food only, Vegetarian"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="planner-accessibility" className="text-xs font-bold text-slate-700 flex items-center gap-1">
            <Accessibility className="w-3.5 h-3.5 text-blue-500" />
            <span>{isBn ? 'বিশেষ প্রয়োজন' : 'Accessibility Needs'}</span>
          </label>
          <input
            id="planner-accessibility"
            type="text"
            value={accessibilityNeeds}
            onChange={(e) => setAccessibilityNeeds(e.target.value)}
            placeholder="e.g. Wheelchair, Senior friendly, No stairs"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
          />
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#0B2545] via-[#134074] to-brand-navy hover:from-brand-navy hover:to-[#0B2545] text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[48px]"
      >
        <Sparkles className="w-4 h-4 text-brand-orange fill-current" />
        <span>{isLoading ? (isBn ? 'এআই ইটিনেরারি তৈরি করছে...' : 'Architecting Grounded Itinerary...') : (isBn ? 'সম্পূর্ণ ট্রিপ প্ল্যান তৈরি করুন' : 'Generate Structured Plan')}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}

export default QuickIntakeForm;
