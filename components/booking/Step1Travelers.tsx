'use client';

import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  ChevronRight,
  AlertCircle,
  Plus,
  Trash2,
  Users,
  LogIn,
  Lock,
  Eye,
  CheckCircle2,
  BookmarkCheck,
  Plane,
  Train,
  Bus,
  Building2,
  Compass,
  Sparkles,
} from 'lucide-react';
import { useBookingStore, TravelerData } from '@/store/bookingStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';

export function Step1Travelers({ onNext }: { onNext: () => void }) {
  const { travelers, setTravelers, updateTraveler, contact, setContact, bookingType } = useBookingStore();
  const { user, isAuthenticated } = useAuthStore();

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [savedTravelers, setSavedTravelers] = useState<any[]>([]);
  const [travelerModes, setTravelerModes] = useState<Record<number, 'MYSELF' | 'SAVED' | 'OTHER'>>({
    0: 'MYSELF',
  });
  const [revealingId, setRevealingId] = useState<Record<number, boolean>>({});
  const [revealedIds, setRevealedIds] = useState<Record<number, string>>({});
  const [revealError, setRevealError] = useState<string | null>(null);
  const [autofilledBadge, setAutofilledBadge] = useState<Record<number, boolean>>({});

  // Centralized omnichannel autofill function for instant user profile population
  const autofillTravelerFromUser = (targetIndex: number = 0, primaryRecord?: any) => {
    if (!user) return;
    const primary =
      primaryRecord ||
      savedTravelers.find((t: any) => t.isPrimary || t.relationship === 'SELF') ||
      savedTravelers[0] ||
      (user as any).primaryTraveler;

    const parts = (primary?.firstName
      ? `${primary.firstName} ${primary.lastName || ''}`
      : user.name || ''
    ).trim().split(/\s+/);
    const firstName = primary?.firstName || parts[0] || 'Traveler';
    const lastName = primary?.lastName || (parts.length > 1 ? parts.slice(1).join(' ') : firstName);

    const rawPassport =
      primary?.passportNumber ||
      (primary?.idType === 'PASSPORT' ? primary.idNumber : '') ||
      (user as any).passportNumber ||
      '';

    const rawNid =
      primary?.nidNumber ||
      (primary?.idType === 'NID' ? primary.idNumber : '') ||
      primary?.idNumber ||
      (user as any).nidNumber ||
      '';

    updateTraveler(targetIndex, {
      title: primary?.title || ((user as any).gender === 'FEMALE' ? 'MS' : 'MR'),
      firstName,
      lastName,
      gender: (primary?.gender || (user as any).gender || 'MALE') as any,
      dateOfBirth: primary?.dateOfBirth || (user as any).dateOfBirth || '1995-01-01',
      nationality: primary?.nationality || (user as any).nationality || 'Bangladeshi',
      idType: primary?.idType || (rawPassport ? 'PASSPORT' : 'NID'),
      passportNumber: rawPassport,
      passportExpiry: primary?.passportExpiry || '',
      nidNumber: rawNid,
      email: primary?.email || user.email || '',
      phone: primary?.phone || user.phone || '',
      saveToProfile: false,
    });

    setContact({
      name: user.name || contact.name,
      email: user.email || contact.email,
      phone: user.phone || contact.phone,
    });

    setAutofilledBadge((prev) => ({ ...prev, [targetIndex]: true }));
    setTimeout(() => {
      setAutofilledBadge((prev) => ({ ...prev, [targetIndex]: false }));
    }, 4000);
  };

  // Load saved travelers when user is authenticated and autofill Traveler 0 (Myself)
  useEffect(() => {
    if (isAuthenticated && user) {
      // 1. Immediately autofill contact info and Traveler 0 from user profile
      autofillTravelerFromUser(0);

      // 2. Fetch saved travelers and update primary profile with expanded/decrypted records
      fetch('/api/account/travelers')
        .then((r) => r.json())
        .then((data) => {
          if (data.success && Array.isArray(data.travelers)) {
            setSavedTravelers(data.travelers);
            const primary =
              data.travelers.find((t: any) => t.isPrimary || t.relationship === 'SELF') ||
              data.travelers[0];

            if (primary && travelerModes[0] === 'MYSELF') {
              autofillTravelerFromUser(0, primary);
            }
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated, user]);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!isAuthenticated) {
      newErrors['auth'] = 'Please log in or create an account to proceed with your booking.';
      setAuthModalOpen(true);
      setErrors(newErrors);
      return false;
    }

    if (!contact.email || !contact.email.includes('@')) {
      newErrors['contactEmail'] = 'Valid contact email is required for tickets & confirmation';
    }
    if (!contact.phone || contact.phone.length < 10) {
      newErrors['contactPhone'] = 'Valid contact mobile number is required';
    }

    travelers.forEach((tr, idx) => {
      if (bookingType !== 'TRAIN') {
        if (!tr.firstName || tr.firstName.trim().length < 2) {
          newErrors[`traveler_${idx}_firstName`] = 'First name as on passport/NID is required';
        }
        if (!tr.lastName || tr.lastName.trim().length < 2) {
          newErrors[`traveler_${idx}_lastName`] = 'Last name is required';
        }
      }
      if (!tr.dateOfBirth) {
        newErrors[`traveler_${idx}_dob`] = 'Date of birth is required';
      }

      // Product-specific validation
      if (bookingType === 'FLIGHT') {
        if (tr.passportNumber && tr.passportNumber.length < 5) {
          newErrors[`traveler_${idx}_passport`] = 'Enter valid passport number';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    if (validate()) {
      onNext();
    }
  };

  const handleAddTraveler = () => {
    const nextIdx = travelers.length;
    setTravelers([
      ...travelers,
      {
        title: 'MR',
        firstName: '',
        lastName: '',
        dateOfBirth: '1995-01-01',
        gender: 'MALE',
        nationality: 'Bangladeshi',
        saveToProfile: false,
      },
    ]);
    setTravelerModes((prev) => ({ ...prev, [nextIdx]: 'OTHER' }));
  };

  const handleRemoveTraveler = (index: number) => {
    if (travelers.length <= 1) return;
    setTravelers(travelers.filter((_, i) => i !== index));
    const nextModes: Record<number, 'MYSELF' | 'SAVED' | 'OTHER'> = {};
    let cursor = 0;
    Object.keys(travelerModes).forEach((k) => {
      const idx = Number(k);
      if (idx !== index) {
        nextModes[cursor] = travelerModes[idx];
        cursor++;
      }
    });
    setTravelerModes(nextModes);
  };

  const setModeForTraveler = (index: number, mode: 'MYSELF' | 'SAVED' | 'OTHER') => {
    setTravelerModes((prev) => ({ ...prev, [index]: mode }));

    if (mode === 'MYSELF' && user) {
      autofillTravelerFromUser(index);
    } else if (mode === 'OTHER') {
      updateTraveler(index, {
        title: 'MR',
        firstName: '',
        lastName: '',
        dateOfBirth: '1995-01-01',
        gender: 'MALE',
        nationality: 'Bangladeshi',
        passportNumber: '',
        nidNumber: '',
        saveToProfile: true,
      });
    }
  };

  const applySavedTraveler = (trProfile: any, targetIndex: number) => {
    setTravelerModes((prev) => ({ ...prev, [targetIndex]: 'SAVED' }));
    const rawPassport =
      trProfile.passportNumber ||
      (trProfile.idType === 'PASSPORT' ? trProfile.idNumber : '') ||
      '';
    const rawNid =
      trProfile.nidNumber ||
      (trProfile.idType === 'NID' ? trProfile.idNumber : '') ||
      trProfile.idNumber ||
      '';

    updateTraveler(targetIndex, {
      title: trProfile.title || 'MR',
      firstName: trProfile.firstName,
      lastName: trProfile.lastName,
      dateOfBirth: trProfile.dateOfBirth || '1995-01-01',
      gender: trProfile.gender || 'MALE',
      nationality: trProfile.nationality || 'Bangladeshi',
      idType: trProfile.idType || (rawPassport ? 'PASSPORT' : 'NID'),
      passportNumber: rawPassport,
      passportIssueDate: trProfile.passportIssueDate || undefined,
      passportExpiry: trProfile.passportExpiry || undefined,
      issuingCountry: trProfile.issuingCountry || undefined,
      nidNumber: rawNid,
      phone: trProfile.phone || undefined,
      email: trProfile.email || undefined,
      mealPreference: trProfile.mealPreference || undefined,
      seatPreference: trProfile.seatPreference || undefined,
      frequentFlyerAirline: trProfile.frequentFlyerAirline || undefined,
      frequentFlyerNumber: trProfile.frequentFlyerNumber || undefined,
      saveToProfile: false,
    });
  };

  const handleRevealId = async (targetIndex: number, travelerId: string) => {
    setRevealingId((prev) => ({ ...prev, [targetIndex]: true }));
    setRevealError(null);
    try {
      const res = await fetch('/api/account/travelers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ travelerId }),
      });
      const data = await res.json();
      if (data.success && data.idNumber) {
        setRevealedIds((prev) => ({ ...prev, [targetIndex]: data.idNumber }));
        if (data.idType === 'PASSPORT') {
          updateTraveler(targetIndex, { passportNumber: data.idNumber });
        } else {
          updateTraveler(targetIndex, { nidNumber: data.idNumber });
        }
      } else if (data.requiresReauth) {
        setRevealError('Please confirm your credentials to reveal sensitive ID numbers.');
        setAuthModalOpen(true);
      } else {
        setRevealError(data.error || 'Failed to decrypt ID number.');
      }
    } catch {
      setRevealError('Network error decrypting ID.');
    } finally {
      setRevealingId((prev) => ({ ...prev, [targetIndex]: false }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(authUser) => {
          setContact({
            name: authUser.name,
            email: authUser.email || contact.email,
            phone: authUser.phone || contact.phone || '+8801819123456',
          });
        }}
      />

      {/* Account Verification & Login Banner */}
      {!isAuthenticated ? (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                <Lock className="w-5 h-5 text-brand-orange" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                    Log in or create an account to book
                  </h4>
                  <span className="px-2 py-0.5 bg-amber-200 text-amber-900 text-[10px] font-black rounded-full uppercase tracking-wider">
                    Required
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 max-w-xl leading-relaxed">
                  To protect your ticket issuance, seat reservations, and refund eligibility, bookings must be tied to a verified account. Browsing and fare searches remain open to everyone.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In / Create Account</span>
            </button>
          </div>
          {errors['auth'] && (
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errors['auth']}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-brand-orange/20 border border-brand-orange/40 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-brand-orange" />
              </div>
              <div>
                <p className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Logged in as {user?.name}</span>
                  <span className="text-[10px] font-medium text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                    Verified Account
                  </span>
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Autofill active. Choose whether this booking is for yourself or someone else.
                </p>
              </div>
            </div>

            {savedTravelers.length > 0 && (
              <div className="text-xs text-slate-400 font-medium">
                {savedTravelers.length} saved traveler{savedTravelers.length > 1 ? 's' : ''} available
              </div>
            )}
          </div>
        </div>
      )}

      {/* Primary Contact Details */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Mail className="w-4 h-4 text-brand-orange" />
            <span>Contact Information (For E-Ticket, SMS & Receipt)</span>
          </h3>
          <span className="text-[11px] font-semibold text-slate-500">
            Autofilled from account
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={contact.email}
              onChange={(e) => setContact({ ...contact, email: e.target.value })}
              placeholder="e.g. name@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
            {errors['contactEmail'] && (
              <p className="text-[11px] text-rose-600 mt-1">{errors['contactEmail']}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mobile Number (Bangladesh) *
            </label>
            <input
              type="tel"
              required
              value={contact.phone}
              onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              placeholder="+880 1819 123456"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
            {errors['contactPhone'] && (
              <p className="text-[11px] text-rose-600 mt-1">{errors['contactPhone']}</p>
            )}
          </div>
        </div>
      </div>

      {/* Traveler Cards */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-brand-navy text-base">
              Passenger / Guest Details ({travelers.length})
            </h3>
            <p className="text-xs text-slate-500">
              Each passenger will receive an immutable snapshot on ticket issuance
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddTraveler}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-brand-orange" />
            <span>Add Passenger</span>
          </button>
        </div>

        {revealError && (
          <div className="flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{revealError}</span>
          </div>
        )}

        {travelers.map((traveler, index) => {
          const currentMode = travelerModes[index] || (index === 0 ? 'MYSELF' : 'OTHER');

          return (
            <div
              key={index}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5 relative transition-all"
            >
              {/* Header: Passenger Number + Removal + 'Booking For' Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-6 h-6 rounded-full bg-brand-orange/10 text-brand-orange font-bold text-xs flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    Passenger #{index + 1} {index === 0 ? '(Primary Traveler)' : ''}
                  </span>
                  {autofilledBadge[index] && (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Autofilled
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {isAuthenticated && user && (
                    <button
                      type="button"
                      onClick={() => autofillTravelerFromUser(index)}
                      className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-brand-orange text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                      title="Autofill this passenger with your profile information"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Autofill My Info</span>
                    </button>
                  )}
                  {travelers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTraveler(index)}
                      className="text-slate-400 hover:text-rose-600 text-xs flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Universal "Booking for" Selection */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Who is this passenger?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Autofills name, DOB and ID
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {index === 0 && (
                    <button
                      type="button"
                      onClick={() => setModeForTraveler(index, 'MYSELF')}
                      className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        currentMode === 'MYSELF'
                          ? 'bg-brand-orange text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Myself ({user?.name || 'Account Holder'})</span>
                    </button>
                  )}

                  {savedTravelers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTravelerModes((prev) => ({ ...prev, [index]: 'SAVED' }))}
                      className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        currentMode === 'SAVED'
                          ? 'bg-brand-navy text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 text-brand-orange" />
                      <span>Saved Traveler</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setModeForTraveler(index, 'OTHER')}
                    className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      currentMode === 'OTHER'
                        ? 'bg-brand-orange text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Someone Else</span>
                  </button>
                </div>

                {/* Saved Traveler Selection Chips */}
                {currentMode === 'SAVED' && savedTravelers.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 mr-1">
                      Choose profile:
                    </span>
                    {savedTravelers.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => applySavedTraveler(st, index)}
                        className="px-2.5 py-1 rounded-md bg-white border border-amber-300 hover:border-brand-orange text-xs font-semibold text-brand-navy hover:text-brand-orange transition-all shadow-2xs"
                      >
                        {st.firstName} {st.lastName} ({st.relationship})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Name and Title Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
                  <select
                    value={traveler.title}
                    onChange={(e) => updateTraveler(index, { title: e.target.value as any })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-orange bg-slate-50"
                  >
                    <option value="MR">MR</option>
                    <option value="MRS">MRS</option>
                    <option value="MS">MS</option>
                    <option value="MSTR">MSTR</option>
                    <option value="MISS">MISS</option>
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    First / Given Name {bookingType === 'TRAIN' ? '(Optional)' : '(as on Passport/NID) *'}
                  </label>
                  <input
                    type="text"
                    required={bookingType !== 'TRAIN'}
                    value={traveler.firstName}
                    onChange={(e) => updateTraveler(index, { firstName: e.target.value })}
                    placeholder={bookingType === 'TRAIN' ? 'Optional — e.g. Tanvir' : 'e.g. Tanvir'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  {errors[`traveler_${index}_firstName`] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors[`traveler_${index}_firstName`]}</p>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Last / Surname {bookingType === 'TRAIN' ? '(Optional)' : '*'}
                  </label>
                  <input
                    type="text"
                    required={bookingType !== 'TRAIN'}
                    value={traveler.lastName}
                    onChange={(e) => updateTraveler(index, { lastName: e.target.value })}
                    placeholder={bookingType === 'TRAIN' ? 'Optional — e.g. Ahmed' : 'e.g. Ahmed'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  {errors[`traveler_${index}_lastName`] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors[`traveler_${index}_lastName`]}</p>
                  )}
                </div>
              </div>

              {/* DOB, Gender, Nationality */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={traveler.dateOfBirth}
                    onChange={(e) => updateTraveler(index, { dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  {errors[`traveler_${index}_dob`] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors[`traveler_${index}_dob`]}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender *</label>
                  <select
                    value={traveler.gender}
                    onChange={(e) => updateTraveler(index, { gender: e.target.value as any })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange bg-slate-50"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nationality</label>
                  <input
                    type="text"
                    value={traveler.nationality}
                    onChange={(e) => updateTraveler(index, { nationality: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>

              {/* Product-Specific Fields */}
              {bookingType === 'FLIGHT' && (
                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-900">
                    <Plane className="w-4 h-4 text-sky-600" />
                    <span>Flight Passport & Travel Document Details</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">Passport Number</label>
                        {traveler.passportNumber?.includes('*') && (
                          <button
                            type="button"
                            onClick={() => handleRevealId(index, (savedTravelers.find(st => st.idNumberMasked === traveler.passportNumber) || {}).id)}
                            className="text-[10px] font-bold text-brand-orange hover:underline flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Reveal</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={traveler.passportNumber || ''}
                        onChange={(e) => updateTraveler(index, { passportNumber: e.target.value })}
                        placeholder="e.g. A08472910"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                      {errors[`traveler_${index}_passport`] && (
                        <p className="text-[11px] text-rose-600 mt-1">{errors[`traveler_${index}_passport`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Passport Expiry Date</label>
                      <input
                        type="date"
                        value={traveler.passportExpiry || ''}
                        onChange={(e) => updateTraveler(index, { passportExpiry: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Issuing Country</label>
                      <input
                        type="text"
                        value={traveler.issuingCountry || 'Bangladesh'}
                        onChange={(e) => updateTraveler(index, { issuingCountry: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>
                  </div>
                </div>
              )}

              {bookingType === 'TRAIN' && (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <Train className="w-4 h-4 text-emerald-600" />
                    <span>Bangladesh Railway NID / Birth Registration (Optional • Max 4 tickets per NID)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">NID / Birth Certificate (Optional)</label>
                        {traveler.nidNumber?.includes('*') && (
                          <button
                            type="button"
                            onClick={() => handleRevealId(index, (savedTravelers.find(st => st.idNumberMasked === traveler.nidNumber) || {}).id)}
                            className="text-[10px] font-bold text-brand-orange hover:underline flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Reveal</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={traveler.nidNumber || ''}
                        onChange={(e) => updateTraveler(index, { nidNumber: e.target.value })}
                        placeholder="Optional — e.g. 1992456789123"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                      {errors[`traveler_${index}_nid`] && (
                        <p className="text-[11px] text-rose-600 mt-1">{errors[`traveler_${index}_nid`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Berth / Seat Preference</label>
                      <select
                        value={traveler.seatPreference || 'ANY'}
                        onChange={(e) => updateTraveler(index, { seatPreference: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      >
                        <option value="ANY">No Preference</option>
                        <option value="WINDOW">Window Seat</option>
                        <option value="AISLE">Aisle Seat</option>
                        <option value="LOWER">Lower Berth</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {(bookingType === 'BUS' || bookingType === 'LAUNCH') && (
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <Bus className="w-4 h-4 text-amber-600" />
                    <span>Boarding & Trip Verification</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Passenger Phone (Optional)</label>
                      <input
                        type="tel"
                        value={traveler.phone || ''}
                        onChange={(e) => updateTraveler(index, { phone: e.target.value })}
                        placeholder="+880 1819..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">NID / Photo ID (Optional for Boarding)</label>
                      <input
                        type="text"
                        value={traveler.nidNumber || ''}
                        onChange={(e) => updateTraveler(index, { nidNumber: e.target.value })}
                        placeholder="e.g. 1992456789123"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Save to Profile Checkbox (When manually entering Someone Else) */}
              {currentMode === 'OTHER' && isAuthenticated && (
                <div className="pt-2 flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id={`save_profile_${index}`}
                    checked={traveler.saveToProfile ?? true}
                    onChange={(e) => updateTraveler(index, { saveToProfile: e.target.checked })}
                    className="w-4 h-4 text-brand-orange border-slate-300 rounded focus:ring-brand-orange"
                  />
                  <label htmlFor={`save_profile_${index}`} className="text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5">
                    <BookmarkCheck className="w-4 h-4 text-brand-teal" />
                    <span>Save this traveler to my account for faster future bookings</span>
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Continue CTA */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-brand-teal shrink-0" />
          <span>Encrypted with AES-256-GCM. Personal data is never shared with third parties.</span>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <span>Continue to Review</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}

export default Step1Travelers;