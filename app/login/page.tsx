'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Compass,
  Briefcase,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';
import Logo from '@/components/ui/Logo';
import { OtpSixBoxInput } from '@/components/auth/OtpSixBoxInput';
import { evaluatePasswordStrength } from '@/lib/auth/passwordStrength';

type UserRole = 'traveler' | 'agent' | 'staff';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '';
  const roleParam = searchParams.get('role');
  const noticeParam = searchParams.get('notice');
  const { login } = useAuthStore();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  // Role segmented tab (matching City Care Hospital's role switcher)
  const initialRole: UserRole =
    roleParam === 'agent'
      ? 'agent'
      : roleParam === 'staff' || roleParam === 'admin'
      ? 'staff'
      : 'traveler';
  const [activeRole, setActiveRole] = useState<UserRole>(initialRole);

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

  // Update default placeholder / sample credentials when switching role
  useEffect(() => {
    if (activeRole === 'agent') {
      if (identifier === '01819123456' || identifier === 'traveler@horizonvoyages.com') {
        setIdentifier('agent@horizonvoyages.com');
      }
    } else if (activeRole === 'staff') {
      if (identifier === '01819123456' || identifier === 'agent@horizonvoyages.com') {
        setIdentifier('admin@horizonvoyages.com');
      }
    } else {
      if (identifier === 'agent@horizonvoyages.com' || identifier === 'admin@horizonvoyages.com') {
        setIdentifier('01819123456');
      }
    }
  }, [activeRole]);

  const getEffectiveRedirect = () => {
    if (redirectParam) return redirectParam;
    if (activeRole === 'agent') return '/agent';
    if (activeRole === 'staff') return '/admin';
    return '/account';
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const targetRedirect = getEffectiveRedirect();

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
          redirectTo: targetRedirect,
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
        window.location.href = data.redirectTo || targetRedirect;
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
    const targetRedirect = getEffectiveRedirect();
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redirectTo: targetRedirect }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        login(data.user);
        window.location.href = data.redirectTo || targetRedirect;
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
    <div
      className="min-h-screen bg-gradient-to-br from-[#071E3D] via-[#0B2545] to-[#134074] flex items-center justify-center p-4 py-12 relative overflow-hidden"
      suppressHydrationWarning
    >
      {/* Ambient background glows matching City Care style */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-orange/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-teal/20 rounded-full blur-3xl pointer-events-none" />

      <div
        className="w-full max-w-[480px] bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/20 relative z-10 space-y-6"
        suppressHydrationWarning
      >
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-1">
            <Logo size="md" />
          </div>
          <h1 className="text-2xl font-black text-brand-navy tracking-tight">
            {view === 'forgot' || view === 'reset'
              ? isBn
                ? 'পাসওয়ার্ড পুনরুদ্ধার করুন'
                : 'Reset Your Password'
              : view === '2fa'
              ? isBn
                ? 'দুই-স্তরের নিরাপত্তা যাচাই (2FA)'
                : 'Two-Factor Verification'
              : isBn
              ? 'হরাইজন ভয়েজেসে স্বাগতম'
              : 'Sign In to Your Account'}
          </h1>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {activeRole === 'agent'
              ? isBn
                ? 'অনুমোদিত ট্রাভেল এজেন্ট বিটুবি (B2B) পোর্টাল'
                : 'Authorized Travel Agent B2B Reservation Network'
              : activeRole === 'staff'
              ? isBn
                ? 'অভ্যন্তরীণ কর্মী ও অ্যাডমিনিস্ট্রেশন পোর্টাল'
                : 'Internal Staff & Administration Management Portal'
              : isBn
              ? 'আপনার ফ্লাইট, হোটেল, ট্রেন ও বাস বুকিং পরিচালনা করুন'
              : 'Manage flight tickets, hotel vouchers, and live travel bookings'}
          </p>
        </div>

        {/* City Care Hospital Style Role Segmented Switcher */}
        {view === 'login' && (
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-1 grid grid-cols-3 gap-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setActiveRole('traveler');
                setError('');
              }}
              className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                activeRole === 'traveler'
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{isBn ? 'ট্রাভেলার' : 'Traveler'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveRole('agent');
                setError('');
              }}
              className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                activeRole === 'agent'
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>{isBn ? 'এজেন্ট' : 'Agent'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveRole('staff');
                setError('');
              }}
              className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                activeRole === 'staff'
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isBn ? 'স্টাফ/অ্যাডমিন' : 'Staff'}</span>
            </button>
          </div>
        )}

        {/* Alerts */}
        {logoutNotice && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{logoutNotice}</span>
          </div>
        )}

        {resetNotice && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{resetNotice}</span>
          </div>
        )}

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

        {/* VIEW: 2FA CHALLENGE */}
        {view === '2fa' && (
          <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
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
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-center font-mono font-bold text-base focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm cursor-pointer shadow-md transition-all active:scale-[0.98]"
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
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-brand-orange hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-[0.98]"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'রিসেট কোড পাঠান' : 'Send Reset Code'}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('login')}
              className="w-full text-xs font-bold text-slate-500 hover:text-brand-navy flex items-center justify-center gap-1 cursor-pointer pt-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isBn ? 'সাইন ইন-এ ফিরে যান' : 'Back to Sign In'}</span>
            </button>
          </form>
        )}

        {/* VIEW: RESET PASSWORD */}
        {view === 'reset' && (
          <form noValidate onSubmit={handleResetSubmit} className="space-y-4">
            {devHint && (
              <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs">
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
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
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
              className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-md transition-all active:scale-[0.98]"
            >
              {isBn ? 'পাসওয়ার্ড আপডেট করুন' : 'Reset Password & Sign In'}
            </button>
          </form>
        )}

        {/* VIEW: MAIN UNIFIED LOGIN (NO OTP REQUIRED) */}
        {view === 'login' && (
          <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Quick-test credential helpers */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] space-y-1.5 text-slate-600">
              <div className="font-bold text-slate-700 flex items-center justify-between">
                <span>💡 Quick Test Credentials (No OTP):</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveRole('traveler');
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
                    setActiveRole('traveler');
                    setIdentifier('traveler@horizonvoyages.com');
                    setPassword('HorizonTravel2026!');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-teal text-brand-navy font-semibold hover:text-brand-teal transition-all cursor-pointer shadow-2xs"
                >
                  ✉️ Email: traveler@...
                </button>
              </div>
            </div>

            {/* Identifier Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {activeRole === 'agent'
                  ? isBn
                    ? 'এজেন্ট ইমেইল অথবা এজেন্ট আইডি'
                    : 'Agent Email or Agency ID'
                  : activeRole === 'staff'
                  ? isBn
                    ? 'স্টাফ ইমেইল অথবা অ্যাডমিন পাসকোড'
                    : 'Staff Email or Admin Passcode'
                  : isBn
                  ? 'মোবাইল নম্বর বা ইমেইল ঠিকানা'
                  : 'Email Address or Mobile Number'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    activeRole === 'agent'
                      ? 'agent@horizonvoyages.com'
                      : activeRole === 'staff'
                      ? 'admin@horizonvoyages.com'
                      : '01819123456 or name@example.com'
                  }
                  aria-label="Mobile number or email"
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password Field with Inline "Forgot password?" matching City Care style */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {isBn ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <Link
                  href={`/forgot-password?role=${activeRole}`}
                  className="text-xs font-bold text-brand-teal hover:underline cursor-pointer"
                >
                  {isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-11 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-brand-orange focus:ring-brand-orange cursor-pointer"
                />
                <span>
                  {isBn
                    ? 'আমাকে মনে রাখুন (Remember me)'
                    : 'Remember me on this device'}
                </span>
              </label>
            </div>

            {/* Primary Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-[#134074] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'লগ ইন করুন' : 'Sign In'}</span>
            </button>

            {/* Google Sign-In (For Traveler role) */}
            {activeRole === 'traveler' && (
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
                  className="w-full py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-3 text-xs font-bold text-slate-700 shadow-sm transition-colors cursor-pointer"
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
            )}

            {/* Bottom Footer Links matching City Care Hospital style */}
            <div className="pt-4 border-t border-slate-100 text-center space-y-2 text-xs text-slate-600">
              {activeRole === 'traveler' ? (
                <p>
                  {isBn ? 'নতুন ভ্রমণকারী?' : 'New traveler?'}{' '}
                  <Link
                    href={`/signup?redirect=${encodeURIComponent(redirectParam)}`}
                    className="font-extrabold text-brand-orange hover:underline"
                  >
                    {isBn ? 'এখানে রেজিস্টার করুন' : 'Register here'}
                  </Link>
                </p>
              ) : activeRole === 'agent' ? (
                <p>
                  {isBn ? 'নতুন ট্রাভেল এজেন্সি পার্টনারশিপ?' : 'Want to join as an agent?'}{' '}
                  <Link
                    href="/corporate"
                    className="font-extrabold text-brand-orange hover:underline"
                  >
                    {isBn ? 'বিটুবি পার্টনারশিপ আবেদন' : 'Apply for B2B Agency'}
                  </Link>
                </p>
              ) : (
                <p className="text-[11px] text-slate-400">
                  {isBn
                    ? 'স্টাফ ও অভ্যন্তরীণ সিস্টেম নিরাপত্তা নীতি সাপেক্ষে পরিচালিত।'
                    : 'Horizon Voyages internal system. Unauthorized access is prohibited.'}
                </p>
              )}

              <p className="text-[11px] text-slate-400">
                <Link href="/manage-booking" className="hover:text-brand-navy underline">
                  {isBn ? 'গেস্ট বুকিং ও টিকিট খুঁজুন' : 'Guest Ticket Lookup'}
                </Link>
                {' • '}
                <Link href="/help" className="hover:text-brand-navy underline">
                  {isBn ? 'সহায়তা কেন্দ্র' : 'Help & Support'}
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
    <Suspense fallback={<div className="min-h-screen bg-brand-navy" />}>
      <LoginContent />
    </Suspense>
  );
}
