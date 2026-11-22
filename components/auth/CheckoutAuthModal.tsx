'use client';

import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  CreditCard,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Phone,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';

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
  
  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('01819123456');
  const [loginPassword, setLoginPassword] = useState('HorizonTravel2026!');
  
  // Signup fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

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
            name: name.trim() || 'Traveler',
            phone: phone.trim() || undefined,
            email: email.trim() || undefined,
            password,
            nidNumber: nidNumber.trim() || undefined,
            idType: 'NID',
            acceptTerms: true,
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
          setError(data.error || (isBn ? 'অ্যাকাউন্ট তৈরি করা যায়নি' : 'Sign-up failed'));
        }
      } else {
        // Direct password login with phone or email (no OTP!)
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: 'PASSWORD',
            identifier: loginIdentifier.trim(),
            password: loginPassword,
            rememberMe: true,
          }),
        });
        const data = await res.json();
        if (data.success && data.user) {
          login(data.user, data.unlinkedGuestBookingsCount || 0);
          onAuthenticated?.(data.user);
          onClose();
        } else {
          setError(
            data.error ||
              (isBn ? 'সঠিক নম্বর/ইমেইল এবং পাসওয়ার্ড দিন' : 'Incorrect mobile number/email or password')
          );
        }
      }
    } catch {
      setError(isBn ? 'নেটওয়ার্ক ত্রুটি হয়েছে' : 'Network error occurred');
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
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-auth-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-2xl space-y-5 relative my-8 animate-in fade-in zoom-in-95">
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
                ? 'সিট হোল্ড ও বিবরণ সুরক্ষিত থাকবে'
                : 'Your booking draft & hold timer remain preserved'}
            </span>
          </div>
          <h3 id="checkout-auth-modal-title" className="text-lg font-extrabold text-brand-navy">
            {mode === 'login'
              ? isBn
                ? 'দ্রুত চেকআউটের জন্য সাইন ইন করুন'
                : 'Sign In with Mobile / Email'
              : isBn
              ? 'নতুন ট্রাভেলার অ্যাকাউন্ট তৈরি করুন'
              : 'Create Your Traveler Account'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'login'
              ? isBn
                ? 'মোবাইল নম্বর বা ইমেইল এবং পাসওয়ার্ড দিয়ে প্রবেশ করুন (কোনো ওটিপি প্রয়োজন নেই)'
                : 'Log in with your number or email & password (No OTP required)'
              : isBn
              ? 'এক ক্লিকে সংরক্ষিত যাত্রীর তথ্য অটো-ফিল করুন'
              : 'Auto-fill saved travelers & national ID instantly across all bookings'}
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
            {isBn ? 'লগ ইন (পাসওয়ার্ড)' : 'Sign In'}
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
            {isBn ? 'নতুন অ্যাকাউন্ট খুলুন' : 'Create Account'}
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
          {mode === 'login' ? (
            /* Direct Password Login (No OTP) */
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'মোবাইল নম্বর বা ইমেইল' : 'Mobile Number or Email Address'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="01819123456 or name@example.com"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isBn ? 'লগ ইন করুন ও চালিয়ে যান' : 'Sign In & Auto-Fill Booking'}</span>
              </button>
            </>
          ) : (
            /* Comprehensive Create Account (No OTP) */
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পূর্ণ নাম (পাসপোর্ট/এনআইডি অনুযায়ী)' : 'Full Name (as on ID)'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tanvir Ahmed"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01712345678"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'জাতীয় পরিচয়পত্র (NID) নম্বর' : 'National ID (NID) Number'}
                  <span className="text-slate-400 font-normal ml-1">(Optional, for instant autofill)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder="e.g. 19901234567890123"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পাসওয়ার্ড' : 'Password (min 8 chars)'}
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isBn ? 'অ্যাকাউন্ট তৈরি করুন ও চালিয়ে যান' : 'Create Account & Continue'}</span>
              </button>
            </>
          )}
        </form>

        {/* Google & Continue as Guest */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-2.5 text-xs font-bold text-slate-700 transition-colors"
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
