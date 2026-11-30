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
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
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

  // Multi-Step Registration (Step 1: Credentials & Contact; Step 2: Traveler Profile for Autofill)
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);

  // Step 1: Account & Credentials
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2: Traveler Profile for Omnichannel Autofill
  const [title, setTitle] = useState<'MR' | 'MRS' | 'MS' | 'MISS'>('MR');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [nationality, setNationality] = useState('Bangladeshi');
  const [address, setAddress] = useState('');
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

  const validateStep1 = () => {
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError(isBn ? 'অনুগ্রহ করে প্রথম ও শেষ নাম দিন।' : 'Please enter your first and last name.');
      return false;
    }
    if (!phone.trim() && !email.trim()) {
      setError(
        isBn
          ? 'অনুগ্রহ করে মোবাইল নম্বর অথবা ইমেইল ঠিকানা প্রদান করুন।'
          : 'Please enter a mobile phone number or an email address.'
      );
      return false;
    }
    if (password.length < 8) {
      setError(
        isBn
          ? 'পাসওয়ার্ড সর্বনিম্ন ৮ অক্ষরের হতে হবে।'
          : 'Password must be at least 8 characters long.'
      );
      return false;
    }
    if (password !== confirmPassword) {
      setError(isBn ? 'পাসওয়ার্ড দুটি মিলছে না।' : 'Passwords do not match.');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setCurrentStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateStep1()) {
      setCurrentStep(1);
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
          acceptTerms,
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
        login(data.user, data.unlinkedGuestBookingsCount || 0);

        setSuccessToast(
          isBn
            ? `স্বাগতম ${data.user.name}! আপনার অ্যাকাউন্ট তৈরি হয়েছে এবং আপনি লগ ইন আছেন।`
            : `Welcome, ${data.user.name}! Your account is created and you are now signed in.`
        );

        const targetUrl = data.redirectTo || redirectParam || '/account';
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 400);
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
    <div
      className="min-h-screen bg-gradient-to-br from-[#071E3D] via-[#0B2545] to-[#134074] flex items-center justify-center p-4 py-12 relative overflow-hidden"
      suppressHydrationWarning
    >
      {/* Ambient background glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-orange/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-teal/20 rounded-full blur-3xl pointer-events-none" />

      <div
        className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/20 relative z-10 space-y-6"
        suppressHydrationWarning
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-1">
            <Logo size="md" />
          </div>
          <h1 className="text-2xl font-black text-brand-navy tracking-tight">
            {isBn ? 'রেজিস্টার করুন — নতুন ট্রাভেলার' : 'Register as a New Traveler'}
          </h1>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {isBn
              ? 'ফ্লাইট, হোটেল, বাস ও ট্রেনের টিকিট বুকিংয়ে ১-ক্লিক অটো-ফিলের সুবিধা পান'
              : 'Create an account to book and autofill flights, hotels, trains & buses instantly'}
          </p>
        </div>

        {/* 2-Step Progress Indicator */}
        <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-1.5 grid grid-cols-2 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              currentStep === 1
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
              1
            </span>
            <span>{isBn ? 'অ্যাকাউন্ট ও লগইন' : 'Account Details'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (validateStep1()) setCurrentStep(2);
            }}
            className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              currentStep === 2
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
              2
            </span>
            <span>{isBn ? 'ভ্রমণকারী প্রোফাইল' : 'Traveler Profile'}</span>
          </button>
        </div>

        {/* Success Toast */}
        {successToast && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5 animate-in fade-in"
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
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 animate-in fade-in"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Honeypot anti-spam */}
          <input
            type="text"
            name="hp_website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
          />

          {/* STEP 1: ACCOUNT & CREDENTIALS */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'প্রথম নাম (First Name)' : 'First Name'} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. Tanvir"
                      className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'শেষ নাম (Last Name)' : 'Last Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Ahmed"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isBn ? 'মোবাইল নম্বর (BD Mobile)' : 'Mobile Phone Number'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01819123456"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john@example.com"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'পাসওয়ার্ড (৮+ অক্ষর)' : 'Password (8+ chars)'} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {password && (
                <div className="text-[11px] text-slate-500">
                  Strength:{' '}
                  <strong className={strength.valid ? 'text-emerald-600' : 'text-amber-600'}>
                    {strength.label}
                  </strong>{' '}
                  — {strength.feedback}
                </div>
              )}

              <button
                type="button"
                onClick={handleNextStep}
                className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-[#134074] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>{isBn ? 'পরবর্তী: ভ্রমণকারী তথ্য পূরণ করুন' : 'Continue to Traveler Profile'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Or Google Signup */}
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
                  className="w-full py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-3 text-xs font-bold text-slate-700 shadow-sm transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                  </svg>
                  <span>{isBn ? 'গুগল দিয়ে রেজিস্টার করুন' : 'Sign up with Google'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: TRAVELER PROFILE FOR BOOKING AUTOFILL */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-3.5 rounded-2xl bg-brand-teal/10 border border-brand-teal/20 text-xs text-brand-navy flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-brand-teal shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {isBn
                    ? 'এই তথ্যগুলো আপনার বুকিংয়ে (ফ্লাইট/হোটেল/ট্রেন) স্বয়ংক্রিয়ভাবে বসে যাবে। আপনি এটি পরে যে কোনো সময় আপডেট করতে পারবেন।'
                    : 'These details are securely saved to autofill passenger forms on your future flight, hotel, and train bookings.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'পদবি (Title)' : 'Title'}
                  </label>
                  <select
                    value={title}
                    onChange={(e) => setTitle(e.target.value as any)}
                    className="w-full px-3 py-3 rounded-2xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  >
                    <option value="MR">Mr. (জনাব)</option>
                    <option value="MRS">Mrs. (জনাবা)</option>
                    <option value="MS">Ms.</option>
                    <option value="MISS">Miss</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'লিঙ্গ' : 'Gender'}
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3 py-3 rounded-2xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  >
                    <option value="MALE">Male (পুরুষ)</option>
                    <option value="FEMALE">Female (নারী)</option>
                    <option value="OTHER">Other (অন্যান্য)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'জন্ম তারিখ' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>

              {/* ID & Document */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isBn ? 'পরিচয়পত্রের ধরন' : 'Document Type'}
                  </label>
                  <select
                    value={idType}
                    onChange={(e) => setIdType(e.target.value as any)}
                    className="w-full px-3 py-3 rounded-2xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  >
                    <option value="NID">National ID (NID)</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="BIRTH_REGISTRATION">Birth Certificate</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {idType === 'PASSPORT'
                      ? isBn
                        ? 'পাসপোর্ট নম্বর'
                        : 'Passport Number'
                      : isBn
                      ? 'জাতীয় পরিচয়পত্র নম্বর (NID)'
                      : 'NID Number'}
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={idType === 'PASSPORT' ? passportNumber : nidNumber}
                      onChange={(e) =>
                        idType === 'PASSPORT'
                          ? setPassportNumber(e.target.value)
                          : setNidNumber(e.target.value)
                      }
                      placeholder={idType === 'PASSPORT' ? 'e.g. A01234567' : 'e.g. 19901234567890'}
                      className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isBn ? 'ঠিকানা ও শহর' : 'Address / City'}
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Banani, Dhaka"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="pt-1 space-y-2 text-xs text-slate-600">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="rounded text-brand-orange focus:ring-brand-orange cursor-pointer"
                  />
                  <span>
                    {isBn ? 'আমি হরাইজন ভয়েজেসের' : 'I agree to the'}{' '}
                    <Link href="/terms" target="_blank" className="font-bold text-brand-navy underline">
                      {isBn ? 'শর্তাবলী' : 'Terms of Service'}
                    </Link>{' '}
                    {isBn ? 'এবং' : '&'}{' '}
                    <Link href="/privacy" target="_blank" className="font-bold text-brand-navy underline">
                      {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
                    </Link>
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="py-3.5 px-5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isBn ? 'পিছনে' : 'Back'}</span>
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3.5 rounded-2xl bg-brand-navy hover:bg-[#134074] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isBn ? 'অ্যাকাউন্ট তৈরি করুন' : 'Complete Registration'}</span>
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Footer Link matching City Care Hospital */}
        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
          <p>
            {isBn ? 'ইতিমধ্যে অ্যাকাউন্ট আছে?' : 'Already have an account?'}{' '}
            <Link
              href={`/login?redirect=${encodeURIComponent(redirectParam)}`}
              className="font-extrabold text-brand-orange hover:underline"
            >
              {isBn ? 'এখানে সাইন ইন করুন' : 'Sign in'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-navy" />}>
      <SignupContent />
    </Suspense>
  );
}
