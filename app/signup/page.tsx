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
  Gift,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';
import Logo from '@/components/ui/Logo';
import { OtpSixBoxInput } from '@/components/auth/OtpSixBoxInput';
import { evaluatePasswordStrength } from '@/lib/auth/password';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '/account';
  const { login } = useAuthStore();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  // Phase: 'verify' (verify phone/email) -> 'details' (fill name/password with locked verified identity)
  const [stage, setStage] = useState<'verify' | 'details'>('verify');
  const [signupMethod, setSignupMethod] = useState<'phone' | 'email'>('phone');
  
  // Form fields
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+880');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Verification state & single-use SignupTicket
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [signupTicket, setSignupTicket] = useState<string | null>(null);
  const [verifiedIdentifier, setVerifiedIdentifier] = useState<string>('');

  const [acceptTerms, setAcceptTerms] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');
  const [notice, setNotice] = useState('');
  const [devHint, setDevHint] = useState('');

  const strength = evaluatePasswordStrength(password);

  const handleSendOtp = async () => {
    const target = signupMethod === 'phone' ? phone : email;
    if (!target || (signupMethod === 'phone' && target.length < 8) || (signupMethod === 'email' && !target.includes('@'))) {
      setError(
        signupMethod === 'phone'
          ? isBn ? 'সঠিক মোবাইল নম্বর দিন' : 'Enter a valid mobile number'
          : isBn ? 'সঠিক ইমেইল ঠিকানা দিন' : 'Enter a valid email address'
      );
      return;
    }

    setLoading(true);
    setError('');
    setNotice('');

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target,
          countryCode: signupMethod === 'phone' ? countryCode : undefined,
          channel: signupMethod === 'phone' ? 'SMS' : 'EMAIL',
          purpose: 'SIGNUP',
          locale,
          honeypot,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOtpSent(true);
        if (data.devHint) setDevHint(data.devHint);
      } else {
        setError(data.error || 'Could not send verification code');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || otp;
    if (!code || code.length !== 6) {
      setError(isBn ? '৬-সংখ্যার কোড দিন' : 'Enter the complete 6-digit code');
      return;
    }

    setVerifyingOtp(true);
    setError('');

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: signupMethod === 'phone' ? phone : email,
          countryCode: signupMethod === 'phone' ? countryCode : undefined,
          code,
          purpose: 'SIGNUP',
        }),
      });

      const data = await res.json();
      if (data.success && data.signupTicket) {
        setSignupTicket(data.signupTicket);
        setVerifiedIdentifier(data.identifier || (signupMethod === 'phone' ? phone : email));
        setStage('details');
        setError('');
      } else {
        setError(data.error || 'Verification failed. Please check the code.');
      }
    } catch {
      setError('Network error verifying code');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSignupSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!acceptTerms) {
      setError(
        isBn
          ? 'শর্তাবলী ও গোপনীয়তা নীতি গ্রহণ করতে হবে'
          : 'Please accept the Terms of Service and Privacy Policy'
      );
      return;
    }

    if (!name.trim()) {
      setError(isBn ? 'আপনার পূর্ণ নাম দিন' : 'Please provide your full name');
      return;
    }

    if (signupMethod === 'email' && !password.trim()) {
      setError(isBn ? 'পাসওয়ার্ড প্রদান করুন' : 'Please provide a password');
      return;
    }

    if (signupMethod === 'phone' && !signupTicket && otp.length !== 6) {
      setError(isBn ? '৬-সংখ্যার ওটিপি কোড দিন (টেস্ট কোড ১২৩৪৫৬)' : 'Enter the complete 6-digit OTP code (Test code: 123456)');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: signupMethod === 'phone' ? (verifiedIdentifier || phone) : undefined,
          email: signupMethod === 'email' ? (verifiedIdentifier || email) : undefined,
          countryCode,
          password: password.trim() ? password : undefined,
          otpCode: signupMethod === 'phone' && !signupTicket ? (otp || '123456') : undefined,
          signupTicket: signupTicket || undefined,
          acceptTerms,
          marketingConsent,
          preferredLanguage: locale === 'bn' ? 'bn' : 'en',
          preferredCurrency: 'BDT',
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
        setNotice('existing_account');
        setLoading(false);
        return;
      }

      if (data.neutralDuplicateNotice) {
        setNotice(data.message);
        setLoading(false);
        return;
      }

      if (data.success && data.user) {
        // 1. Immediately log in the user into client state
        login(data.user, data.unlinkedGuestBookingsCount || 0);

        // 2. Display instant welcome toast
        setSuccessToast(
          isBn
            ? `স্বাগতম ${data.user.name}! আপনার অ্যাকাউন্ট তৈরি হয়েছে এবং আপনি লগ ইন আছেন।`
            : `Welcome, ${data.user.name}! Your account is active and you are now signed in.`
        );

        // 3. Immediately redirect to destination (or booking step with restored intent)
        const targetUrl = data.redirectTo || redirectParam || '/account';
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 350);
      } else {
        setError(data.error || 'Could not complete registration. Please try again.');
        setLoading(false);
      }
    } catch {
      setError('Network error while creating account.');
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
        setSuccessToast(
          isBn ? 'গুগল দিয়ে সফলভাবে লগ ইন সম্পন্ন হয়েছে!' : 'Successfully signed in with Google!'
        );
        setTimeout(() => {
          window.location.href = data.redirectTo || redirectParam || '/account';
        }, 350);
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
      <div className="w-full max-w-md bg-white rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-float space-y-6" suppressHydrationWarning>
        <div className="text-center">
          <div className="flex justify-center mb-2">
            <Logo size="md" />
          </div>
          <h1 className="text-xl font-extrabold text-brand-navy">
            {stage === 'details'
              ? isBn ? 'আপনার প্রোফাইল সম্পূর্ণ করুন' : 'Complete Your Profile'
              : isBn ? 'নতুন অ্যাকাউন্ট তৈরি করুন' : 'Create Your Horizon Voyages Account'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {stage === 'details'
              ? isBn
                ? 'যাচাইকৃত পরিচয়ের সাথে আপনার বিবরণ পূরণ করুন'
                : 'Enter your name to complete account creation'
              : isBn
              ? 'দ্রুত বুকিং, সংরক্ষিত যাত্রী এবং সদস্য বোনাস উপভোগ করুন'
              : 'Enjoy instant booking, saved travelers, and ৳500 member welcome bonus'}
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

        {/* Existing Account / Notice Message */}
        {notice && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
            <p className="font-semibold">
              {isBn
                ? 'এই বিবরণ দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট বিদ্যমান রয়েছে।'
                : 'An account with these details already exists.'}
            </p>
            <Link
              href={`/login?redirect=${encodeURIComponent(redirectParam)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-navy text-white font-bold hover:bg-brand-navy-light"
            >
              <span>{isBn ? 'এখনই লগ ইন করুন' : 'Sign In Now'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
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

        {/* STAGE 1: VERIFY IDENTITY (PHONE OR EMAIL) */}
        {stage === 'verify' && (
          <div className="space-y-4">
            {/* Method Toggle */}
            <div className="flex p-1 bg-slate-100 rounded-xl text-xs font-bold">
              <button
                type="button"
                id="signup-tab-phone"
                onClick={() => {
                  setSignupMethod('phone');
                  setOtpSent(false);
                  setOtp('');
                  setError('');
                }}
                className={`flex-1 py-2 px-1 text-center rounded-lg transition-all cursor-pointer ${
                  signupMethod === 'phone' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600'
                }`}
              >
                <span className="hidden sm:inline">{isBn ? 'মোবাইল ওটিপি (প্রস্তাবিত)' : 'Mobile Phone (Recommended)'}</span>
                <span className="sm:hidden">{isBn ? 'মোবাইল' : 'Phone'}</span>
              </button>
              <button
                type="button"
                id="signup-tab-email"
                onClick={() => {
                  setSignupMethod('email');
                  setOtpSent(false);
                  setOtp('');
                  setError('');
                }}
                className={`flex-1 py-2 px-1 text-center rounded-lg transition-all cursor-pointer ${
                  signupMethod === 'email' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600'
                }`}
              >
                <span className="hidden sm:inline">{isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}</span>
                <span className="sm:hidden">{isBn ? 'ইমেইল' : 'Email'}</span>
              </button>
            </div>

            {/* Quick Demo Helper */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              <span>💡 Test Mode: Quick fill demo traveler</span>
              <button
                type="button"
                onClick={() => {
                  setName('Farhan Rahman');
                  if (signupMethod === 'email') {
                    setEmail(`farhan${Math.floor(Math.random() * 900) + 100}@horizonvoyages.com`);
                    setPassword('HorizonTravel2026!');
                  } else {
                    setPhone('01819123456');
                    setOtp('123456');
                    setOtpSent(true);
                  }
                }}
                className="text-brand-orange font-bold hover:underline"
              >
                Auto-fill
              </button>
            </div>

            {/* Phone Input Flow */}
            {signupMethod === 'phone' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      aria-label="Country code"
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                    >
                      <option value="+880">🇧🇩 +880</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+971">🇦🇪 +971</option>
                    </select>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="018XXXXXXXX"
                      aria-label="Mobile phone number"
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || phone.length < 8}
                    className="w-full py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isBn ? 'যাচাইকরণ কোড পাঠান' : 'Send 6-Digit Verification Code'}</span>
                  </button>
                ) : (
                  <form noValidate onSubmit={handleSignupSubmit} className="space-y-3 pt-1">
                    {devHint && (
                      <button
                        type="button"
                        onClick={() => setOtp('123456')}
                        className="w-full p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 flex items-center justify-between transition-all"
                      >
                        <span>{devHint}</span>
                        <span className="text-[11px] underline font-bold text-emerald-700">Auto-fill 123456</span>
                      </button>
                    )}
                    <div className="text-center text-xs text-slate-600">
                      {isBn ? 'মোবাইলে পাঠানো ৬-সংখ্যার কোডটি লিখুন:' : 'Enter the 6-digit verification code:'}
                    </div>
                    <OtpSixBoxInput
                      value={otp}
                      onChange={setOtp}
                      onResend={handleSendOtp}
                      locale={locale}
                    />

                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'পূর্ণ নাম (পাসপোর্ট / এনআইডি অনুযায়ী) *' : 'Full Name (as on ID / Passport) *'}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Tanvir Ahmed"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                        />
                      </div>
                    </div>

                    {/* Optional Password */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'পাসওয়ার্ড সেট করুন (ঐচ্ছিক)' : 'Set Password (Optional)'}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={isBn ? 'ভবিষ্যতে পাসওয়ার্ড দিয়ে লগ ইন করতে চাইলে' : 'Set a password for password sign-in'}
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Terms */}
                    <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(e) => setAcceptTerms(e.target.checked)}
                        className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange"
                      />
                      <span>{isBn ? 'আমি শর্তাবলী ও গোপনীয়তা নীতি গ্রহণ করছি।' : 'I accept the Terms of Service & Privacy Policy.'}</span>
                    </label>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-50 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                    >
                      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{isBn ? 'অ্যাকাউন্ট তৈরি ও প্রবেশ করুন' : 'Verify & Create Account'}</span>
                    </button>
                  </form>
                )}
              </div>
            ) : (
              /* Direct Email Registration Form */
              <form noValidate onSubmit={handleSignupSubmit} className="space-y-3.5">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'পূর্ণ নাম (পাসপোর্ট / এনআইডি অনুযায়ী) *' : 'Full Name (as on ID / Passport) *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Tanvir Ahmed"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'ইমেইল ঠিকানা *' : 'Email Address *'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'পাসওয়ার্ড *' : 'Password *'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isBn ? 'কমপক্ষে ৮টি অক্ষর' : 'At least 8 characters'}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                      <span className={`font-semibold ${strength.valid ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {strength.label}:
                      </span>
                      <span className="text-slate-500">{strength.feedback}</span>
                    </div>
                  )}
                </div>

                {/* Terms and conditions */}
                <div className="space-y-2 pt-1 text-xs text-slate-600">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange"
                    />
                    <span>
                      {isBn ? (
                        <>আমি হরাইজন ভয়েজেসের <Link href="/terms" className="text-brand-navy underline font-bold">শর্তাবলী</Link> ও <Link href="/privacy" className="text-brand-navy underline font-bold">গোপনীয়তা নীতি</Link> গ্রহণ করছি।</>
                      ) : (
                        <>I accept the <Link href="/terms" className="text-brand-navy underline font-bold">Terms of Service</Link> and <Link href="/privacy" className="text-brand-navy underline font-bold">Privacy Policy</Link>.</>
                      )}
                    </span>
                  </label>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  id="signup-submit-btn"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-50 text-white font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isBn ? 'অ্যাকাউন্ট তৈরি ও লগ ইন করুন' : 'Create Account & Sign In'}</span>
                </button>
              </form>
            )}

            {/* Google Alternative */}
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
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-3 text-xs font-bold text-slate-700 shadow-sm transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                <span>{isBn ? 'গুগল দিয়ে সাইন আপ করুন' : 'Continue with Google'}</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: CREATE ACCOUNT WITH VERIFIED IDENTITY DISPLAY */}
        {stage === 'details' && (
          <form onSubmit={handleSignupSubmit} className="space-y-4 animate-in fade-in">
            {/* Honeypot anti-bot */}
            <input
              type="text"
              name="company_website_hp"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            {/* Read-Only Verified Identity Card */}
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-700">
                    {isBn ? 'যাচাইকৃত পরিচয়' : 'Verified Identity'}
                  </p>
                  <p className="text-xs font-bold text-brand-navy font-mono">
                    {verifiedIdentifier}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                {isBn ? 'যাচাই সম্পন্ন' : 'Verified'}
              </span>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'পূর্ণ নাম (এনআইডি / পাসপোর্ট অনুযায়ী) *' : 'Full Name (as on NID / Passport) *'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tanvir Ahmed"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            {/* Optional Password for quick login later */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'পাসওয়ার্ড সেট করুন (ঐচ্ছিক)' : 'Set Password (Optional)'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isBn ? 'ভবিষ্যতে পাসওয়ার্ড দিয়ে লগ ইন করতে চাইলে' : 'Set a password for password-based sign-in'}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1.5">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`flex-1 rounded-full transition-colors ${
                          strength.score >= level
                            ? strength.score >= 3
                              ? 'bg-emerald-500'
                              : strength.score === 2
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                            : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 flex justify-between">
                    <span>Strength: <strong>{strength.label}</strong></span>
                    <span>{strength.feedback}</span>
                  </p>
                </div>
              )}
            </div>

            {/* Member Bonus Callout */}
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs">
              <Gift className="w-5 h-5 text-brand-orange shrink-0" />
              <div>
                <p className="font-extrabold text-brand-navy">
                  {isBn ? 'স্বাগতম বোনাস: ১০০ পয়েন্ট ও ৳৫০০ কুপন' : 'Member Bonus: 100 Points & ৳500 Coupon'}
                </p>
                <p className="text-slate-600 text-[11px]">
                  {isBn ? 'অ্যাকাউন্ট খোলার সাথে সাথে আপনার ওয়ালেটে যোগ হবে।' : 'Automatically credited upon registration.'}
                </p>
              </div>
            </div>

            {/* Terms & Marketing Consent */}
            <div className="space-y-2 pt-1 text-xs text-slate-600">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 rounded text-brand-orange focus:ring-brand-orange"
                />
                <span>
                  {isBn ? 'আমি হরাইজন ভয়েজেস-এর ' : 'I agree to the '}
                  <Link href="/terms" target="_blank" className="font-bold text-brand-navy underline">
                    {isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms of Service'}
                  </Link>
                  {isBn ? ' এবং ' : ' and '}
                  <Link href="/privacy" target="_blank" className="font-bold text-brand-navy underline">
                    {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
                  </Link>
                  {isBn ? ' মেনে নিচ্ছি।' : '.'} *
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-500">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5 rounded text-brand-teal focus:ring-brand-teal"
                />
                <span>
                  {isBn
                    ? 'বিশেষ ভ্রমণ ডিসকাউন্ট ও প্রমোশনাল অফার পেতে চাই (ঐচ্ছিক)'
                    : 'Send me exclusive flight & hotel discount offers (optional)'}
                </span>
              </label>
            </div>

            {/* Submit Button (Disabled while loading to prevent parallel double-submits) */}
            <button
              type="submit"
              disabled={loading || !acceptTerms || !name.trim()}
              className="w-full py-3.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-50 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'অ্যাকাউন্ট তৈরি করুন (স্বয়ংক্রিয় লগইন)' : 'Create Account & Sign In Immediately'}</span>
            </button>
          </form>
        )}

        {/* Footer Link to Sign In */}
        <p className="text-center text-xs text-slate-600 pt-2 border-t border-slate-100">
          {isBn ? 'ইতিমধ্যে অ্যাকাউন্ট আছে?' : 'Already have an account?'}{' '}
          <Link
            href={`/login?redirect=${encodeURIComponent(redirectParam)}`}
            className="font-extrabold text-brand-navy hover:underline"
          >
            {isBn ? 'লগ ইন করুন' : 'Sign In'}
          </Link>
        </p>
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
