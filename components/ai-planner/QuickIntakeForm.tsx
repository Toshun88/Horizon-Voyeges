'use client';

import React, { useState, useEffect } from 'react';
import { PlannerFormInput, RoomSharing } from '@/lib/ai-planner/schemas';
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  Wallet,
  Bus,
  Building2,
  Utensils,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  GraduationCap,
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

const GROUP_DESTINATIONS = [
  "Cox's Bazar",
  'Sajek Valley',
  'Sylhet & Sreemangal',
  'Bandarban',
  "Saint Martin's Island",
  'Sundarbans',
];

const ORIGIN_CITIES = [
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Sylhet',
  'Khulna',
  'Cumilla',
  'Gazipur',
  'Mymensingh',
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

  const [tripType, setTripType] = useState<PlannerFormInput['tripType']>('university_rag_tour');
  const [groupName, setGroupName] = useState('');
  const [destination, setDestination] = useState(initialDestination || "Cox's Bazar");
  const [origin, setOrigin] = useState('Dhaka');
  const [startDate, setStartDate] = useState(() => getTodayDateString(5));
  const [durationDays, setDurationDays] = useState(initialDurationDays || 3);
  const [memberCount, setMemberCount] = useState(40);
  const [perPersonBudgetBDT, setPerPersonBudgetBDT] = useState(5500);

  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [preferredTransport, setPreferredTransport] =
    useState<PlannerFormInput['preferredTransport']>('bus');
  const [roomSharing, setRoomSharing] = useState<RoomSharing>('quad');
  const [hotelStarLevel, setHotelStarLevel] =
    useState<PlannerFormInput['hotelStarLevel']>('budget');
  const [dietaryNeeds, setDietaryNeeds] = useState('Halal Group Catering');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'bonfire',
    'sports',
    'sightseeing',
  ]);

  useEffect(() => {
    if (initialDestination) {
      setDestination(initialDestination);
    }
  }, [initialDestination]);

  const groupCategories: Array<{ id: PlannerFormInput['tripType']; label: string }> = [
    { id: 'university_rag_tour', label: isBn ? '🎓 র‍্যাগ ট্যুর' : '🎓 Rag Tour' },
    { id: 'study_tour', label: isBn ? '📚 স্টাডি ট্যুর' : '📚 Study Tour' },
    { id: 'batch_reunion', label: isBn ? '🎉 ব্যাচ রিইউনিয়ন' : '🎉 Reunion' },
    { id: 'friends_group', label: isBn ? '⛺ বন্ধুদের গ্রুপ' : '⛺ Friends Group' },
    { id: 'corporate_retreat', label: isBn ? '🏢 অফিস ট্যুর' : '🏢 Team Retreat' },
  ];

  const groupActivities = [
    { id: 'bonfire', label: isBn ? 'বনফায়ার ও BBQ' : 'Bonfire & BBQ' },
    { id: 'cultural', label: isBn ? 'সাংস্কৃতিক সন্ধ্যা' : 'Cultural Night' },
    { id: 'sports', label: isBn ? 'ক্রিকেট / ফুটবল' : 'Group Sports' },
    { id: 'photography', label: isBn ? 'ব্যাচ জার্সি ফটোশুট' : 'Jersey Photo Shoot' },
    { id: 'sightseeing', label: isBn ? 'সাইটসিয়িং' : 'Sightseeing' },
    { id: 'adventure', label: isBn ? 'হাইকিং ও বোট' : 'Trekking & Boating' },
  ];

  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeMembers = Math.max(2, Math.min(300, memberCount));
    onSubmit({
      destination: destination.trim() || "Cox's Bazar",
      origin,
      groupName: groupName.trim(),
      startDate: startDate || getTodayDateString(5),
      durationDays,
      travelers: { adults: safeMembers, children: 0, infants: 0 },
      budgetMinBDT: Math.round(perPersonBudgetBDT * 0.6),
      budgetMaxBDT: perPersonBudgetBDT,
      budgetMode: 'per_person',
      tripType,
      roomSharing,
      pace: 'moderate',
      interests: selectedInterests,
      preferredTransport,
      hotelStarLevel,
      dietaryNeeds,
      accessibilityNeeds: '',
      currency: 'BDT',
      language: isBn ? 'bn' : 'en',
    });
  };

  const totalGroupPool = perPersonBudgetBDT * Math.max(2, memberCount);

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5"
    >
      {/* Clean Group Header */}
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base sm:text-lg font-black text-brand-navy flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-brand-orange" />
          <span>
            {isBn ? 'গ্রুপ বা ইউনিভার্সিটি র‍্যাগ ট্যুর সাজান' : 'Plan Your Group / Rag Tour'}
          </span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isBn
            ? 'সদস্য সংখ্যা, রুম শেয়ারিং ও জনপ্রতি চাঁদা দিন — এআই পুরো রুটিন ও বাজেট তৈরি করে দেবে।'
            : 'Enter your group size, destination, and per-person fee to generate your full schedule & group budget.'}
        </p>
      </div>

      {/* 1. Group Tour Type */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-700 block">
          {isBn ? 'গ্রুপ ট্যুরের ধরন' : 'Group Tour Type'}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {groupCategories.map((cat) => {
            const active = tripType === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setTripType(cat.id);
                  if (cat.id === 'corporate_retreat') {
                    setRoomSharing('twin');
                    setHotelStarLevel('4_star');
                  } else {
                    setRoomSharing('quad');
                    setHotelStarLevel('budget');
                  }
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-brand-navy text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Group / Batch Name + Destination */}
      <div className="space-y-3">
        <div>
          <label htmlFor="planner-group-name" className="text-xs font-bold text-slate-700 block mb-1">
            {isBn ? 'ব্যাচ / বিশ্ববিদ্যালয় / গ্রুপের নাম (ঐচ্ছিক)' : 'Batch / University / Group Name (Optional)'}
          </label>
          <input
            id="planner-group-name"
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. CSE '21 Batch Rag Tour, DU / BUET Excursion"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="planner-destination"
              className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-brand-orange" />
              <span>{isBn ? 'গন্তব্য (কোথায় যাবেন?)' : 'Group Destination'}</span>
            </label>
            {onSuggestDestinationClick && (
              <button
                type="button"
                onClick={onSuggestDestinationClick}
                className="text-[11px] font-bold text-brand-orange hover:underline cursor-pointer"
              >
                ✨ {isBn ? 'সেরা র‍্যাগ ট্যুর স্পট দেখুন' : 'Suggest group spot'}
              </button>
            )}
          </div>

          <input
            id="planner-destination"
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="e.g. Cox's Bazar, Sajek Valley, Sylhet, Bandarban, Sundarbans"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
            required
          />

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {GROUP_DESTINATIONS.map((place) => {
              const active = destination.toLowerCase() === place.toLowerCase();
              return (
                <button
                  key={place}
                  type="button"
                  onClick={() => {
                    setDestination(place);
                    if (place === 'Sundarbans') {
                      setPreferredTransport('launch');
                      setPerPersonBudgetBDT(7500);
                    } else if (place.includes('Sylhet') || place.includes('Sajek') || place.includes('Bandarban')) {
                      setPreferredTransport('bus');
                      setPerPersonBudgetBDT(5000);
                    } else {
                      setPreferredTransport('bus');
                      setPerPersonBudgetBDT(5500);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-brand-navy text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {place.replace(' Island', '')}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Departure City, Duration & Start Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label htmlFor="planner-origin" className="text-xs font-bold text-slate-700 block">
            {isBn ? 'যাত্রার শহর / ক্যাম্পাস' : 'From City'}
          </label>
          <select
            id="planner-origin"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none"
          >
            {ORIGIN_CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 block">
            {isBn ? 'কত দিন?' : 'Days'}
          </label>
          <div className="flex items-center gap-1">
            {[2, 3, 4, 5].map((d) => (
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

        <div className="sm:col-span-2 xl:col-span-1 space-y-1">
          <label htmlFor="planner-start-date" className="text-xs font-bold text-slate-700 block">
            {isBn ? 'যাত্রার তারিখ' : 'Start Date'}
          </label>
          <input
            id="planner-start-date"
            type="date"
            value={startDate}
            min={getTodayDateString(0)}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-brand-navy"
          />
        </div>
      </div>

      {/* 4. Group Size (Members / Students) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="planner-group-size" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            <span>{isBn ? 'মোট সদস্য সংখ্যা (শিক্ষার্থী / বন্ধু)' : 'Group Size (Total Members)'}</span>
          </label>
          <span className="text-xs font-black text-brand-navy bg-slate-100 px-2.5 py-0.5 rounded-full">
            {memberCount} {isBn ? 'জন' : 'members'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Decrease group members"
            onClick={() => setMemberCount((prev) => Math.max(5, prev - 5))}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm cursor-pointer shrink-0"
          >
            −5
          </button>
          <input
            id="planner-group-size"
            type="number"
            min={2}
            max={300}
            value={memberCount}
            onChange={(e) => setMemberCount(Math.max(2, Math.min(300, Number(e.target.value) || 2)))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-center text-sm font-black text-brand-navy focus:outline-none focus:border-brand-navy"
          />
          <button
            type="button"
            aria-label="Increase group members"
            onClick={() => setMemberCount((prev) => Math.min(300, prev + 5))}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm cursor-pointer shrink-0"
          >
            +5
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {[
            { count: 15, label: '15 Friends' },
            { count: 25, label: '25 Batch' },
            { count: 40, label: '40 (1 Bus)' },
            { count: 80, label: '80 (2 Bus)' },
          ].map((preset) => (
            <button
              key={preset.count}
              type="button"
              onClick={() => setMemberCount(preset.count)}
              className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                memberCount === preset.count
                  ? 'border-brand-navy bg-brand-navy/5 text-brand-navy'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Per-Person Budget (Chanda / Fee) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <label
            htmlFor="planner-budget-slider"
            className="text-slate-700 flex items-center gap-1.5"
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isBn ? 'জনপ্রতি বাজেট / চাঁদা' : 'Budget Per Person (Fee / Chanda)'}</span>
          </label>
          <span className="text-brand-navy font-black text-sm">
            ৳{perPersonBudgetBDT.toLocaleString()} / person
          </span>
        </div>
        <input
          id="planner-budget-slider"
          aria-label="Per-person Budget in BDT"
          type="range"
          min="2000"
          max="25000"
          step="500"
          value={perPersonBudgetBDT}
          onChange={(e) => setPerPersonBudgetBDT(Number(e.target.value))}
          className="w-full accent-brand-navy cursor-pointer"
        />
        <div className="flex items-center justify-between gap-2">
          {[
            { label: isBn ? 'সাশ্রয়ী (৳৩.৫k/জন)' : 'Student Saver (৳3.5k)', val: 3500 },
            { label: isBn ? 'স্ট্যান্ডার্ড (৳৫.৫k)' : 'Standard (৳5.5k)', val: 5500 },
            { label: isBn ? 'প্রিমিয়াম (৳১০k)' : 'Premium (৳10k)', val: 10000 },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              onClick={() => setPerPersonBudgetBDT(preset.val)}
              className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                perPersonBudgetBDT === preset.val
                  ? 'border-brand-navy bg-brand-navy/5 text-brand-navy'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100 flex items-center justify-between">
          <span>{isBn ? 'সম্ভাব্য মোট গ্রুপ ফান্ড:' : 'Target Total Group Pool:'}</span>
          <strong className="text-brand-navy font-black">
            ৳{totalGroupPool.toLocaleString()} ({memberCount} members)
          </strong>
        </div>
      </div>

      {/* Collapsible Group Transport & Room Sharing */}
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
                ? 'গ্রুপ পরিবহন, রুম শেয়ারিং ও অ্যাক্টিভিটি'
                : 'Group Transport, Room Sharing & Activities'}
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="planner-transport"
                  className="text-xs font-bold text-slate-700 flex items-center gap-1"
                >
                  <Bus className="w-3.5 h-3.5 text-brand-orange" />
                  <span>{isBn ? 'গ্রুপ পরিবহন' : 'Group Transport'}</span>
                </label>
                <select
                  id="planner-transport"
                  value={preferredTransport}
                  onChange={(e) => setPreferredTransport(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
                >
                  <option value="bus">Reserved Coach / AC Bus</option>
                  <option value="train">Train (Group Seats)</option>
                  <option value="launch">Launch / Chartered Ship</option>
                  <option value="flight">Flight</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="planner-room-sharing"
                  className="text-xs font-bold text-slate-700 flex items-center gap-1"
                >
                  <Building2 className="w-3.5 h-3.5 text-brand-teal" />
                  <span>{isBn ? 'রুম শেয়ারিং' : 'Room Sharing'}</span>
                </label>
                <select
                  id="planner-room-sharing"
                  value={roomSharing}
                  onChange={(e) => setRoomSharing(e.target.value as RoomSharing)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
                >
                  <option value="quad">Quad Share (4/room — Rag Saver)</option>
                  <option value="triple">Triple Share (3/room)</option>
                  <option value="twin">Twin Share (2/room)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {isBn ? 'গ্রুপ অ্যাক্টিভিটি' : 'Group Activities'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {groupActivities.map((item) => {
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

            <div className="space-y-1">
              <label
                htmlFor="planner-dietary"
                className="text-xs font-bold text-slate-700 flex items-center gap-1"
              >
                <Utensils className="w-3.5 h-3.5 text-rose-500" />
                <span>{isBn ? 'গ্রুপ খাবার ব্যবস্থা' : 'Group Catering / Food'}</span>
              </label>
              <input
                id="planner-dietary"
                type="text"
                value={dietaryNeeds}
                onChange={(e) => setDietaryNeeds(e.target.value)}
                placeholder="e.g. Halal Group Buffet, Biryani & BBQ"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
              />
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
              ? 'গ্রুপ ট্যুর প্ল্যান তৈরি হচ্ছে...'
              : 'Creating Group Tour Plan...'
            : isBn
            ? 'গ্রুপ ট্যুর প্ল্যান তৈরি করুন'
            : 'Create Group Tour Plan'}
        </span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}

export default QuickIntakeForm;
