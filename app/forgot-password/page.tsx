'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { useTranslation } from '@/lib/translations';
import { OtpSixBoxInput } from '@/components/auth/OtpSixBoxInput';
import { evaluatePasswordStrength } from '@/lib/auth/passwordStrength';

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const roleParam = searchParams.get('role') || 'traveler';
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [identifier, setIdentifier] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [devHint, setDevHint] = useState('');

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const isEmail = identifier.includes('@');
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: identifier.trim(),
          channel: isEmail ? 'EMAIL' : 'SMS',
          purpose: 'PASSWORD_RESET',
          locale,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setStep('verify');
        if (data.devHint) setDevHint(data.devHint);
      } else {
        setError(data.error || (isBn ? 'রিসেট কোড পাঠাতে সমস্যা হয়েছে' : 'Unable to send reset code.'));
      }
    } catch {
      setError(isBn ? 'নেটওয়ার্ক ত্রুটি হয়েছে' : 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const isEmail = identifier.includes('@');
      const res = await fetch('/api/auth/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: identifier.trim(),
          channel: isEmail ? 'EMAIL' : 'SMS',
          code: resetOtp,
          newPassword,
          locale,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message || (isBn ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!' : 'Password reset successfully!'));
        setTimeout(() => {
          router.push(`/login?role=${encodeURIComponent(roleParam)}&notice=reset_success`);
        }, 1200);
      } else {
        setError(data.error || (isBn ? 'রিসেট ব্যর্থ হয়েছে' : 'Password reset failed'));
      }
    } catch {
      setError(isBn ? 'নেটওয়ার্ক ত্রুটি হয়েছে' : 'Network error occurred');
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
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-orange/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-teal/20 rounded-full blur-3xl pointer-events-none" />

      <div
        className="w-full max-w-[480px] bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/20 relative z-10 space-y-6"
        suppressHydrationWarning
      >
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-1">
            <Logo size="md" />
          </div>
          <h1 className="text-2xl font-black text-brand-navy tracking-tight">
            {isBn ? 'পাসওয়ার্ড রিসেট করুন' : 'Reset your password'}
          </h1>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {step === 'request'
              ? isBn
                ? 'আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বর দিন। আমরা একটি নিশ্চিতকরণ কোড পাঠাব।'
                : 'Enter your registered email address or mobile number to receive a reset code.'
              : isBn
              ? 'প্রাপ্ত কোড এবং আপনার নতুন পাসওয়ার্ড দিন।'
              : 'Enter the verification code and set your new account password.'}
          </p>
        </div>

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

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {step === 'request' ? (
          <form noValidate onSubmit={handleSendResetCode} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isBn ? 'ইমেইল অথবা মোবাইল নম্বর' : 'Email Address or Mobile Number'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or 01819123456"
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !identifier.trim()}
              className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-[#134074] disabled:opacity-50 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'রিসেট কোড পাঠান' : 'Send reset code'}</span>
            </button>
          </form>
        ) : (
          <form noValidate onSubmit={handleResetPassword} className="space-y-4">
            {devHint && (
              <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-mono">
                {devHint}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isBn ? '৬-সংখ্যার ভেরিফিকেশন কোড' : '6-Digit Verification Code'}
              </label>
              <OtpSixBoxInput value={resetOtp} onChange={setResetOtp} locale={locale} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isBn ? 'নতুন পাসওয়ার্ড' : 'New Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
              </div>
              {newPassword && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Strength: <strong>{pwStrength.label}</strong> — {pwStrength.feedback}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !pwStrength.valid || resetOtp.length < 6}
              className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-[#134074] disabled:opacity-50 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm & Save Password'}</span>
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 text-center text-xs">
          <Link
            href={`/login?role=${encodeURIComponent(roleParam)}`}
            className="inline-flex items-center gap-1.5 font-bold text-slate-600 hover:text-brand-navy transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isBn ? 'লগ ইনে ফিরে যান' : 'Back to sign in'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-navy" />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
