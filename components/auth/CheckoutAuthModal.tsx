'use client';

import React, { useState } from 'react';
import {
  X,
  Phone,
  Mail,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';
import { OtpSixBoxInput } from './OtpSixBoxInput';

interface CheckoutAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated?: (user: any) => void;
}

export function CheckoutAuthModal({
  isOpen,
  onClose,
  onAuthenticated,
}: CheckoutAuthModalProps) {
  const { login } = useAuthStore();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [authTab, setAuthTab] = useState<'phone' | 'email'>('phone');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('01819123456');
  const [countryCode, setCountryCode] = useState('+880');
  const [email, setEmail] = useState('traveler@horizonvoyages.com');
  const [password, setPassword] = useState('HorizonTravel2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devHint, setDevHint] = useState('');

  if (!isOpen) return null;

  const handleSendOtp = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: phone,
          countryCode,
          channel: 'SMS',
          purpose: mode === 'signup' ? 'SIGNUP' : 'LOGIN',
          locale,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOtpSent(true);
        if (data.devHint) setDevHint(data.devHint);
      } else {
        setError(data.error || 'Could not send OTP');
      }
    } catch {
      setError('Network error sending OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name || 'Traveler',
            phone: authTab === 'phone' ? phone : undefined,
            email: authTab === 'email' ? email : undefined,
            countryCode,
            password: authTab === 'email' ? password : undefined,
            otpCode: authTab === 'phone' ? otpCode : undefined,
            acceptTerms,
            marketingConsent: false,
            preferredLanguage: locale,
          }),
        });
        const data = await res.json();
        if (data.success && data.user) {
          login(data.user, data.unlinkedGuestBookingsCount || 0);
          onAuthenticated?.(data.user);
          onClose();
        } else {
          setError(data.error || data.message || 'Sign-up failed');
        }
      } else {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: authTab === 'phone' ? 'PHONE_OTP' : 'EMAIL',
            phone: authTab === 'phone' ? phone : undefined,
            countryCode,
            otpCode: authTab === 'phone' ? otpCode : undefined,
            email: authTab === 'email' ? email : undefined,
            password: authTab === 'email' ? password : undefined,
            rememberMe: true,
          }),
        });
        const data = await res.json();
        if (data.success && data.user) {
          login(data.user, data.unlinkedGuestBookingsCount || 0);
          onAuthenticated?.(data.user);
          onClose();
        } else {
          setError(data.error || 'Incorrect details');
        }
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.success && data.user) {
        login(data.user);
        onAuthenticated?.(data.user);
        onClose();
      } else {
        setError(data.error || 'Google sign-in unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-auth-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-2xl space-y-5 relative animate-in fade-in zoom-in-95">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-brand-teal text-[11px] font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {isBn
                ? 'সিট হোল্ড ও টাইমার সুরক্ষিত থাকবে'
                : 'Your held seats & timer remain preserved'}
            </span>
          </div>
          <h3 id="checkout-auth-modal-title" className="text-lg font-extrabold text-brand-navy">
            {mode === 'login'
              ? isBn
                ? 'দ্রুত চেকআউটের জন্য সাইন ইন করুন'
                : 'Sign In for Faster Checkout'
              : isBn
              ? 'নতুন অ্যাকাউন্ট তৈরি করুন'
              : 'Create Your Traveler Account'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isBn
              ? 'সংরক্ষিত যাত্রীর তথ্য অটো-ফিল করুন অথবা গেস্ট হিসেবে চালিয়ে যান'
              : 'Auto-fill saved travelers & earn loyalty points, or continue as guest anytime'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex p-1 bg-slate-100 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              mode === 'login' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600'
            }`}
          >
            {isBn ? 'লগ ইন' : 'Log In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              mode === 'signup' ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-600'
            }`}
          >
            {isBn ? 'অ্যাকাউন্ট খুলুন' : 'Create Account'}
          </button>
        </div>

        {/* Method Tabs: Phone OTP vs Email */}
        <div className="flex gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setAuthTab('phone');
              setError('');
            }}
            className={`flex-1 py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 ${
              authTab === 'phone'
                ? 'border-brand-orange bg-amber-50/50 text-brand-navy'
                : 'border-slate-200 text-slate-600'
            }`}
          >
            <Phone className="w-3.5 h-3.5 text-brand-orange" />
            <span>{isBn ? 'মোবাইল ওটিপি' : 'Mobile OTP'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('email');
              setError('');
            }}
            className={`flex-1 py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 ${
              authTab === 'email'
                ? 'border-brand-orange bg-amber-50/50 text-brand-navy'
                : 'border-slate-200 text-slate-600'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-brand-teal" />
            <span>{isBn ? 'ইমেইল ও পাসওয়ার্ড' : 'Email & Password'}</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'পূর্ণ নাম (পাসপোর্ট/এনআইডি অনুযায়ী)' : 'Full Name (as on ID)'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tanvir Ahmed"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
          )}

          {authTab === 'phone' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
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
                    placeholder="01819123456"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>

              {!otpSent ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-xs flex items-center justify-center gap-2"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isBn ? 'ওটিপি কোড পাঠান' : 'Send 6-Digit OTP'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhone('01819123456');
                      setOtpCode('123456');
                      setOtpSent(true);
                    }}
                    className="w-full py-1.5 text-[11px] text-slate-500 hover:text-brand-orange bg-slate-50 border border-slate-200 rounded-lg font-medium transition-all"
                  >
                    💡 Test Demo: Quick Fill 123456
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {devHint && (
                    <button
                      type="button"
                      onClick={() => setOtpCode('123456')}
                      className="w-full p-2 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] flex items-center justify-between border border-emerald-200 hover:bg-emerald-100 transition-all"
                    >
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                        <span>{devHint}</span>
                      </div>
                      <span className="font-bold underline text-emerald-700">Auto-fill 123456</span>
                    </button>
                  )}
                  <OtpSixBoxInput
                    value={otpCode}
                    onChange={setOtpCode}
                    onResend={handleSendOtp}
                    locale={locale}
                  />
                  <button
                    type="submit"
                    disabled={loading || otpCode.length < 6}
                    className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-50 text-white font-bold text-xs"
                  >
                    {isBn ? 'যাচাই করে চালিয়ে যান' : 'Verify & Continue Checkout'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {mode === 'login'
                    ? isBn
                      ? 'সাইন ইন করুন'
                      : 'Sign In & Auto-Fill'
                    : isBn
                    ? 'অ্যাকাউন্ট তৈরি করুন'
                    : 'Create Account & Continue'}
                </span>
              </button>
            </div>
          )}
        </form>

        {/* Google & Continue as Guest */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-2.5 text-xs font-bold text-slate-700"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
            </svg>
            <span>{isBn ? 'গুগল দিয়ে চালিয়ে যান' : 'Continue with Google'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
          >
            {isBn ? 'গেস্ট হিসেবে বুকিং চালিয়ে যান' : 'Continue as Guest (No Account Required)'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CheckoutAuthModal;
