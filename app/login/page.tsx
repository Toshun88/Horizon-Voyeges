'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Mail,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  Phone,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';
import Logo from '@/components/ui/Logo';
import { OtpSixBoxInput } from '@/components/auth/OtpSixBoxInput';
import { evaluatePasswordStrength } from '@/lib/auth/passwordStrength';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '/account';
  const noticeParam = searchParams.get('notice');
  const { login } = useAuthStore();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const logoutNotice =
    noticeParam === 'logged_out'
      ? isBn
        ? 'আপনি সফলভাবে অ্যাকাউন্ট থেকে লগ আউট করেছেন।'
        : 'You have been successfully signed out.'
      : noticeParam === 'inactivity_timeout'
      ? isBn
        ? 'নিরাপত্তার স্বার্থে নিষ্ক্রিয়তার কারণে সাইন আউট করা হয়েছে।'
        : 'You were signed out due to inactivity.'
      : null;

  const [view, setView] = useState<'login' | 'forgot' | 'reset' | '2fa'>('login');
  
  // Unified Identifier (Mobile Phone or Email) + Password
  const [identifier, setIdentifier] = useState('01819123456');
  const [password, setPassword] = useState('HorizonTravel2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // 2FA TOTP state
  const [totpCode, setTotpCode] = useState('');

  // Password Recovery state
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetNotice, setResetNotice] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devHint, setDevHint] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'PASSWORD',
          identifier: identifier.trim(),
          password,
          totpCode: view === '2fa' ? totpCode : undefined,
          rememberMe,
          redirectTo: redirectParam,
        }),
      });

      const data = await res.json();
      if (data.requiresTwoFactor) {
        setView('2fa');
        if (data.error) setError(data.error);
        setLoading(false);
        return;
      }

      if (data.success && data.user) {
        login(data.user, data.unlinkedGuestBookingsCount || 0);
        window.location.href = data.redirectTo || redirectParam || '/account';
      } else {
        setError(
          data.error ||
            (isBn
              ? 'মোবাইল নম্বর/ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।'
              : 'Incorrect mobile number/email or password.')
        );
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
        body: JSON.stringify({ redirectTo: redirectParam }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        login(data.user);
        window.location.href = data.redirectTo || redirectParam || '/account';
      } else {
        setError(data.error || 'Google sign-in could not be completed');
      }
    } catch {
      setError('Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const isEmail = recoveryIdentifier.includes('@');
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: recoveryIdentifier,
          channel: isEmail ? 'EMAIL' : 'SMS',
          purpose: 'PASSWORD_RESET',
          locale,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setView('reset');
        if (data.devHint) setDevHint(data.devHint);
      } else {
        setError(data.error || 'Unable to send reset code');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const isEmail = recoveryIdentifier.includes('@');
      const res = await fetch('/api/auth/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: recoveryIdentifier,
          channel: isEmail ? 'EMAIL' : 'SMS',
          code: resetOtp,
          newPassword,
          locale,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setView('login');
        setIdentifier(recoveryIdentifier);
        setResetNotice(data.message || 'Password reset successful. Please sign in.');
      } else {
        setError(data.error || 'Reset failed');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const pwStrength = evaluatePasswordStrength(newPassword);

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 py-12" suppressHydrationWarning>
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-6" suppressHydrationWarning>
        <div className="text-center">
          <div className="flex justify-center mb-2">
            <Logo size="md" />
          </div>
          <h1 className="text-xl font-extrabold text-brand-navy">
            {view === 'forgot' || view === 'reset'
              ? isBn
                ? 'পাসওয়ার্ড পুনরুদ্ধার করুন'
                : 'Recover Your Account'
              : view === '2fa'
              ? isBn
                ? 'দুই-স্তরের নিরাপত্তা যাচাই (2FA)'
                : 'Two-Factor Verification (2FA)'
              : isBn
              ? 'হরাইজন ভয়েজেস-এ সাইন ইন করুন'
              : 'Sign In to Horizon Voyages'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isBn
              ? 'ফ্লাইট টিকিট, হোটেল ভাউচার, ট্রেন ও বাস বুকিং পরিচালনা করুন'
              : 'Access your flight tickets, hotel vouchers, train & bus bookings'}
          </p>
        </div>

        {logoutNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{logoutNotice}</span>
          </div>
        )}

        {resetNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{resetNotice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* VIEW: 2FA CHALLENGE */}
        {view === '2fa' && (
          <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              {isBn
                ? 'আপনার অথেন্টিকেটর অ্যাপ থেকে ৬-সংখ্যার কোড অথবা ব্যাকআপ রিকভারি কোড দিন।'
                : 'Enter the 6-digit code from your Authenticator app or a single-use recovery code.'}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? '২এফএ কোড / রিকভারি কোড' : 'Authenticator or Recovery Code'}
              </label>
              <input
                type="text"
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456 or HV9A-4K2M"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-center font-mono font-bold text-base focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm cursor-pointer shadow-md"
            >
              {loading ? 'Verifying...' : isBn ? 'যাচাই করে প্রবেশ করুন' : 'Verify & Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setView('login')}
              className="w-full text-xs font-bold text-slate-500 hover:text-brand-navy cursor-pointer"
            >
              {isBn ? 'পিছনে যান' : 'Back to Sign In'}
            </button>
          </form>
        )}

        {/* VIEW: FORGOT PASSWORD */}
        {view === 'forgot' && (
          <form noValidate onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'ইমেইল অথবা মোবাইল নম্বর' : 'Registered Email or Mobile Number'}
              </label>
              <input
                type="text"
                required
                value={recoveryIdentifier}
                onChange={(e) => setRecoveryIdentifier(e.target.value)}
                placeholder="traveler@horizonvoyages.com or 01819123456"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'রিসেট কোড পাঠান' : 'Send Single-Use Reset Code'}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('login')}
              className="w-full text-xs font-bold text-slate-500 hover:text-brand-navy flex items-center justify-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isBn ? 'লগ ইনে ফিরে যান' : 'Back to Sign In'}</span>
            </button>
          </form>
        )}

        {/* VIEW: RESET PASSWORD */}
        {view === 'reset' && (
          <form noValidate onSubmit={handleResetSubmit} className="space-y-4">
            {devHint && (
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs">
                {devHint}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isBn ? '৬-সংখ্যার রিসেট কোড' : '6-Digit Reset Code'}
              </label>
              <OtpSixBoxInput value={resetOtp} onChange={setResetOtp} locale={locale} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'নতুন পাসওয়ার্ড (সর্বনিম্ন ৮ অক্ষর)' : 'New Password (min 8 characters)'}
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
              {newPassword && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Strength: <strong>{pwStrength.label}</strong> — {pwStrength.feedback}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !pwStrength.valid || resetOtp.length < 6}
              className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-md"
            >
              {isBn ? 'পাসওয়ার্ড আপডেট করুন' : 'Reset Password & Sign Out Other Devices'}
            </button>
          </form>
        )}

        {/* VIEW: MAIN UNIFIED LOGIN (NO OTP REQUIRED) */}
        {view === 'login' && (
          <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Quick-test credential helpers */}
            <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] space-y-1.5 text-slate-600">
              <div className="font-bold text-slate-700 flex items-center justify-between">
                <span>💡 Test Credentials (No OTP):</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('01819123456');
                    setPassword('HorizonTravel2026!');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-orange text-brand-navy font-semibold hover:text-brand-orange transition-all cursor-pointer shadow-2xs"
                >
                  📱 Mobile: 01819123456
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('traveler@horizonvoyages.com');
                    setPassword('HorizonTravel2026!');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-teal text-brand-navy font-semibold hover:text-brand-teal transition-all cursor-pointer shadow-2xs"
                >
                  ✉️ Email: traveler@...
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isBn ? 'মোবাইল নম্বর বা ইমেইল ঠিকানা' : 'Mobile Number or Email Address'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="01819123456 or name@example.com"
                  aria-label="Mobile number or email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  {isBn ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryIdentifier(identifier);
                    setView('forgot');
                    setError('');
                  }}
                  className="text-[11px] font-bold text-brand-teal hover:underline cursor-pointer"
                >
                  {isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded text-brand-orange focus:ring-brand-orange"
              />
              <span>
                {isBn
                  ? 'আমাকে ৩০ দিনের জন্য মনে রাখুন (Remember me)'
                  : 'Remember me on this device for 30 days'}
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'সাইন ইন করুন' : 'Sign In'}</span>
            </button>

            {/* Google Sign-In */}
            <div className="pt-1">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-3 text-[11px] text-slate-400 uppercase font-medium">
                  {isBn ? 'অথবা' : 'Or'}
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-3 text-xs font-bold text-slate-700 shadow-sm transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                <span>{isBn ? 'গুগল দিয়ে চালিয়ে যান' : 'Continue with Google'}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 text-center space-y-2 text-xs text-slate-600">
              <p>
                {isBn ? 'এখনও অ্যাকাউন্ট নেই?' : "Don't have an account yet?"}{' '}
                <Link
                  href={`/signup?redirect=${encodeURIComponent(redirectParam)}`}
                  className="font-extrabold text-brand-orange hover:underline"
                >
                  {isBn ? 'নতুন অ্যাকাউন্ট খুলুন' : 'Create Free Account'}
                </Link>
              </p>
              <p className="text-[11px] text-slate-400">
                <Link href="/manage-booking" className="hover:text-brand-navy underline">
                  {isBn ? 'গেস্ট বুকিং ও টিকিট খুঁজুন' : 'Guest Ticket Lookup'}
                </Link>
                {' • '}
                <Link href="/admin/login" className="hover:text-brand-navy underline">
                  {isBn ? 'স্টাফ/অ্যাডমিন লগইন' : 'Staff / Admin 2FA Login'}
                </Link>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-bg" />}>
      <LoginContent />
    </Suspense>
  );
}
