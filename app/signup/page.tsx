'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  CreditCard,
  MapPin,
  Calendar,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';
import Logo from '@/components/ui/Logo';
import { evaluatePasswordStrength } from '@/lib/auth/passwordStrength';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '/account';
  const { login } = useAuthStore();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  // Personal Details
  const [title, setTitle] = useState<'MR' | 'MRS' | 'MS' | 'MISS'>('MR');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [nationality, setNationality] = useState('Bangladeshi');
  const [address, setAddress] = useState('');

  // Contact & Auth
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Travel Documents for Omnichannel Booking Autofill
  const [idType, setIdType] = useState<'NID' | 'PASSPORT' | 'BIRTH_REGISTRATION'>('NID');
  const [nidNumber, setNidNumber] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('');

  // Consents & Honeypot
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side validations
    if (!firstName.trim() || !lastName.trim()) {
      setError(isBn ? 'অনুগ্রহ করে প্রথম ও শেষ নাম পূরণ করুন।' : 'Please enter your first and last name.');
      return;
    }

    if (!phone.trim() && !email.trim()) {
      setError(
        isBn
          ? 'অনুগ্রহ করে মোবাইল নম্বর অথবা ইমেইল ঠিকানা প্রদান করুন।'
          : 'Please provide either a mobile number or an email address.'
      );
      return;
    }

    if (password.length < 8) {
      setError(
        isBn
          ? 'পাসওয়ার্ড সর্বনিম্ন ৮ অক্ষরের হতে হবে।'
          : 'Password must be at least 8 characters long.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        isBn ? 'পাসওয়ার্ড দুটি মিলছে না।' : 'Passwords do not match.'
      );
      return;
    }

    if (!acceptTerms) {
      setError(
        isBn
          ? 'আমাদের শর্তাবলী ও গোপনীয়তা নীতি মেনে নেওয়া আবশ্যক।'
          : 'You must agree to the Terms of Service & Privacy Policy.'
      );
      return;
    }

    setLoading(true);

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          title,
          gender,
          dateOfBirth: dateOfBirth || undefined,
          nationality,
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          password,
          idType,
          nidNumber: nidNumber.trim() || undefined,
          passportNumber: passportNumber.trim() || undefined,
          passportExpiry: passportExpiry || undefined,
          marketingConsent,
          preferredLanguage: locale,
          honeypot,
          redirectTo: redirectParam,
        }),
      });

      const data = await res.json();

      if (res.status === 409 || data.code === 'ACCOUNT_ALREADY_EXISTS') {
        setError(
          data.error ||
            (isBn
              ? 'এই মোবাইল বা ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে। লগ ইন করুন।'
              : 'An account with this phone number or email already exists. Please sign in.')
        );
        setLoading(false);
        return;
      }

      if (data.success && data.user) {
        // Immediate login into client session store
        login(data.user, data.unlinkedGuestBookingsCount || 0);

        setSuccessToast(
          isBn
            ? `স্বাগতম ${data.user.name}! আপনার অ্যাকাউন্ট তৈরি হয়েছে এবং আপনি লগ ইন আছেন।`
            : `Welcome, ${data.user.name}! Your account is created and you are now signed in.`
        );

        const targetUrl = data.redirectTo || redirectParam || '/account';
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 350);
      } else {
        setError(data.error || 'Could not complete registration. Please try again.');
        setLoading(false);
      }
    } catch {
      setError(isBn ? 'নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redirectTo: redirectParam }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        login(data.user);
        window.location.href = data.redirectTo || redirectParam || '/account';
      } else {
        setError(data.error || 'Google sign-up was not completed');
        setLoading(false);
      }
    } catch {
      setError('Google sign-up failed.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-3 sm:p-4 py-8 sm:py-12" suppressHydrationWarning>
      <div className="w-full max-w-2xl bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-float space-y-6" suppressHydrationWarning>
        <div className="text-center">
          <div className="flex justify-center mb-2">
            <Logo size="md" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-navy">
            {isBn ? 'নতুন ট্রাভেলার অ্যাকাউন্ট তৈরি করুন' : 'Create Your Traveler Account'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {isBn
              ? 'ব্যক্তিগত তথ্য সংরক্ষণ করে ফ্লাইট, হোটেল, ট্রেন ও বাসে দ্রুত অটো-ফিল উপভোগ করুন'
              : 'Save personal details for instant 1-click autofill when booking Flights, Hotels, Trains & Buses'}
          </p>
        </div>

        {/* Welcome Success Toast */}
        {successToast && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5 animate-in fade-in"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Autofill Value Proposition Banner */}
        <div className="p-3 rounded-2xl bg-brand-teal/5 border border-brand-teal/20 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
          <div className="text-xs text-brand-navy leading-relaxed">
            <span className="font-bold">Instant Booking Autofill:</span> All details entered below are securely encrypted and automatically populated when you book any travel service. No OTP required to create or access your account.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Honeypot anti-spam field */}
          <input
            type="text"
            name="hp_website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
          />

          {/* SECTION 1: PERSONAL DETAILS */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <User className="w-4 h-4 text-brand-orange" />
              <h2 className="text-sm font-bold text-brand-navy">
                {isBn ? '১. ব্যক্তিগত বিবরণ (পাসপোর্ট/এনআইডি অনুযায়ী)' : '1. Personal Details (As on ID / Passport)'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পদবি (Title)' : 'Title'}
                </label>
                <select
                  value={title}
                  onChange={(e) => setTitle(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <option value="MR">Mr. (জনাব)</option>
                  <option value="MRS">Mrs. (জনাবা)</option>
                  <option value="MS">Ms.</option>
                  <option value="MISS">Miss</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'প্রথম নাম' : 'First Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Tanvir"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'শেষ নাম' : 'Last Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. Ahmed"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'জন্ম তারিখ' : 'Date of Birth'}
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'লিঙ্গ' : 'Gender'}
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <option value="MALE">Male (পুরুষ)</option>
                  <option value="FEMALE">Female (মহিলা)</option>
                  <option value="OTHER">Other (অন্যান্য)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'জাতীয়তা' : 'Nationality'}
                </label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="Bangladeshi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'বর্তমান ঠিকানা ও শহর' : 'Present Address / City'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. House 42, Road 11, Banani, Dhaka"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          {/* SECTION 2: CONTACT & CREDENTIALS */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Lock className="w-4 h-4 text-brand-orange" />
              <h2 className="text-sm font-bold text-brand-navy">
                {isBn ? '২. যোগাযোগ ও লগইন পাসওয়ার্ড' : '2. Contact & Login Credentials'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'মোবাইল নম্বর' : 'Mobile Number (BD 11-digit)'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <span className="text-[10px] text-slate-400">Used for booking SMS & tickets</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tanvir@example.com"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <span className="text-[10px] text-slate-400">Used for e-tickets & booking invoices</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসওয়ার্ড (সর্বনিম্ন ৮ অক্ষর)' : 'Password (min 8 characters)'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {password && (
                  <p className="text-[10px] text-slate-500 mt-1">
                    Strength: <strong className="text-brand-navy">{strength.label}</strong>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: TRAVEL IDENTITY DOCUMENTS FOR AUTOFILL */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <CreditCard className="w-4 h-4 text-brand-orange" />
              <h2 className="text-sm font-bold text-brand-navy">
                {isBn ? '৩. ভ্রমণ পরিচয়পত্র (স্বয়ংক্রিয় বুকিং অটোফিলের জন্য)' : '3. Travel Identity Documents (For Booking Autofill)'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পরিচয়পত্রের ধরন' : 'Primary Document Type'}
                </label>
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <option value="NID">National ID (জাতীয় পরিচয়পত্র - এনআইডি)</option>
                  <option value="PASSPORT">Passport (আন্তর্জাতিক পাসপোর্ট)</option>
                  <option value="BIRTH_REGISTRATION">Birth Registration (জন্ম নিবন্ধন)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'এনআইডি / সনদ নম্বর' : 'National ID (NID) / Document Number'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder="e.g. 19901234567890123"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <span className="text-[10px] text-slate-400">Autofilled on Bangladesh Railway trains & domestic flights</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসপোর্ট নম্বর (ঐচ্ছিক)' : 'Passport Number (Optional)'}
                </label>
                <input
                  type="text"
                  value={passportNumber}
                  onChange={(e) => setPassportNumber(e.target.value)}
                  placeholder="e.g. A01234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
                <span className="text-[10px] text-slate-400">Autofilled on International flights & Visa applications</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসপোর্ট মেয়াদ উত্তীর্ণের তারিখ' : 'Passport Expiry Date (Optional)'}
                </label>
                <input
                  type="date"
                  value={passportExpiry}
                  onChange={(e) => setPassportExpiry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: TERMS & SUBMIT */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange"
              />
              <span>
                {isBn
                  ? 'আমি হরাইজন ভয়েজেসের সেবা শর্তাবলী ও গোপনীয়তা নীতি মেনে নিচ্ছি।'
                  : 'I agree to the Horizon Voyages Terms of Service, Privacy Policy & traveler data storage.'}
              </span>
            </label>

            <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange"
              />
              <span>
                {isBn
                  ? 'বিশেষ অফার, ফ্লাইট ডিসকাউন্ট ও ট্রাভেল ভাউচার সংক্রান্ত বিজ্ঞপ্তি পেতে চাই।'
                  : 'Send me special member discounts, holiday vouchers, and price drop notifications.'}
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer mt-4"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'অ্যাকাউন্ট তৈরি করুন ও লগ ইন হন' : 'Create Account & Sign In'}</span>
            </button>
          </div>
        </form>

        {/* Google Quick Signup */}
        <div className="pt-2">
          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-3 text-[11px] text-slate-400 uppercase font-medium">
              {isBn ? 'অথবা' : 'Or'}
            </span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignup}
            disabled={loading}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-3 text-xs font-bold text-slate-700 shadow-sm transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
            </svg>
            <span>{isBn ? 'গুগল দিয়ে সরাসরি একাউন্ট খুলুন' : 'Sign Up Instantly with Google'}</span>
          </button>
        </div>

        <div className="pt-2 text-center text-xs text-slate-600">
          <p>
            {isBn ? 'ইতিমধ্যে একটি অ্যাকাউন্ট আছে?' : 'Already have an account?'}{' '}
            <Link
              href={`/login?redirect=${encodeURIComponent(redirectParam)}`}
              className="font-extrabold text-brand-orange hover:underline"
            >
              {isBn ? 'এখনই লগ ইন করুন' : 'Sign In with Mobile / Email'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-bg" />}>
      <SignupContent />
    </Suspense>
  );
}
