'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Lock, Mail, KeyRound, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import Logo from '@/components/ui/Logo';

export default function AdminLoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();

  const [email, setEmail] = useState('admin@horizonvoyages.com');
  const [password, setPassword] = useState('HorizonAdmin2026!');
  const [totpCode, setTotpCode] = useState('');
  const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'EMAIL',
          email,
          password,
          totpCode: step === '2fa' ? totpCode : undefined,
          rememberMe: false,
          redirectTo: '/admin',
        }),
      });

      const data = await res.json();
      if (data.requiresTwoFactor) {
        setStep('2fa');
        if (data.error) setError(data.error);
        setLoading(false);
        return;
      }

      if (data.success && data.user) {
        if (data.user.role !== 'ADMIN' && data.user.role !== 'STAFF') {
          setError('Access denied: ADMIN or STAFF role required.');
          setLoading(false);
          return;
        }
        login(data.user);
        router.push('/admin');
      } else {
        setError(data.error || 'Incorrect credentials');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-8 border border-slate-200 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <Logo size="md" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-navy text-white text-[11px] font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" />
            <span>Admin & Staff Security Gate (Mandatory 2FA)</span>
          </div>
          <h1 className="text-xl font-extrabold text-brand-navy">
            Operations & Ticketing Sign In
          </h1>
          <p className="text-xs text-slate-500">
            Restricted to authorized Horizon Voyages ADMIN and STAFF accounts with TOTP 2FA.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 'credentials' ? (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Staff / Admin Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3 animate-in fade-in">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <strong>Mandatory 2FA Verification:</strong> Enter the 6-digit TOTP code from your Authenticator app or a backup recovery code.
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  6-Digit TOTP Code / Recovery Code *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    autoFocus
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="000000"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-center font-mono font-bold text-base focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {step === 'credentials'
                ? 'Continue to 2FA Verification'
                : 'Verify 2FA & Enter Admin Portal'}
            </span>
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <Link href="/login" className="hover:text-brand-navy flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Customer Login</span>
          </Link>
          <Link href="/admin" className="hover:text-brand-orange font-bold">
            Emergency Passcode Console &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
