'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Building2,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Plane,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { formatPrice } from '@/lib/utils';

export default function AgentPortalPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [agentProfile, setAgentProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Onboarding application form state
  const [agencyName, setAgencyName] = useState('');
  const [tradeLicenseNo, setTradeLicenseNo] = useState('');
  const [civilAviationNo, setCivilAviationNo] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && (user?.role === 'AGENT' || user?.role === 'ADMIN')) {
      setLoading(true);
      fetch('/api/agent')
        .then((r) => r.json())
        .then((d) => {
          if (d.success) {
            setAgentProfile(d.agentProfile);
            setBookings(d.bookings || []);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [isAuthenticated, user]);

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agencyName,
          tradeLicenseNo,
          civilAviationNo,
          contactPerson,
          businessEmail,
          businessPhone,
          businessAddress,
          password,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
      } else {
        setError(data.error || 'Application failed');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated && (user?.role === 'AGENT' || user?.role === 'ADMIN') && agentProfile) {
    const creditLimitBDT = (agentProfile.creditLimitPaisa || 0) / 100;
    const usedCreditBDT = (agentProfile.usedCreditPaisa || 0) / 100;
    const availableCreditBDT = Math.max(0, creditLimitBDT - usedCreditBDT);

    return (
      <div className="min-h-screen bg-brand-bg py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-brand-navy text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-brand-teal text-white text-[10px] font-extrabold uppercase">
                Verified B2B Travel Partner ({agentProfile.approvalStatus})
              </span>
              <h1 className="text-2xl font-extrabold mt-2">{agentProfile.agencyName}</h1>
              <p className="text-xs text-slate-300 mt-1">
                Trade License: {agentProfile.tradeLicenseNo} &bull; ATAB/CAAB: {agentProfile.civilAviationNo || 'N/A'}
              </p>
            </div>
            <Link
              href="/flights"
              className="px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-xs flex items-center gap-2"
            >
              <Plane className="w-4 h-4" />
              <span>Book B2B Partner Inventory</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-bold uppercase">B2B Commission Rate</span>
              <p className="text-2xl font-extrabold text-brand-teal mt-1">
                {agentProfile.commissionRatePercent}%
              </p>
              <span className="text-[11px] text-slate-400">Applied on net partner fares</span>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-bold uppercase">Available Credit Limit</span>
              <p className="text-2xl font-extrabold text-brand-navy mt-1">
                {formatPrice(availableCreditBDT, 'BDT', 'en')}
              </p>
              <span className="text-[11px] text-slate-400">
                Total Limit: {formatPrice(creditLimitBDT, 'BDT', 'en')}
              </span>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-bold uppercase">Utilized Credit</span>
              <p className="text-2xl font-extrabold text-brand-orange mt-1">
                {formatPrice(usedCreditBDT, 'BDT', 'en')}
              </p>
              <span className="text-[11px] text-slate-400">{bookings.length} Partner Bookings</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg py-12 px-4 sm:px-6">
      <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-brand-teal text-xs font-extrabold">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Horizon Voyages B2B Partner Network</span>
          </div>
          <h1 className="text-2xl font-extrabold text-brand-navy">
            B2B Travel Agency Onboarding
          </h1>
          <p className="text-xs text-slate-500">
            Apply for wholesale flight, hotel, bus, launch, and train inventory access with dedicated credit limits and partner commission tiers.
          </p>
        </div>

        {submitted ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-base font-extrabold text-emerald-950">
              B2B Partner Application Received!
            </h2>
            <p className="text-xs text-emerald-800">
              Our commercial verification team will review your Trade License and activate your B2B credit limit within 24 hours.
            </p>
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-bold"
            >
              Proceed to Agent Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleApplySubmit} className="space-y-4 text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Registered Agency Name *</label>
                <input
                  type="text"
                  required
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Bengal Wings Travel Ltd."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Trade License Number *</label>
                <input
                  type="text"
                  required
                  value={tradeLicenseNo}
                  onChange={(e) => setTradeLicenseNo(e.target.value)}
                  placeholder="TRAD/DNCC/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">ATAB / CAAB License (Optional)</label>
                <input
                  type="text"
                  value={civilAviationNo}
                  onChange={(e) => setCivilAviationNo(e.target.value)}
                  placeholder="ATAB-XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Authorized Contact Person *</label>
                <input
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Rafiqul Islam"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Business Email *</label>
                <input
                  type="email"
                  required
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="b2b@agency.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Business Phone (BD) *</label>
                <input
                  type="tel"
                  required
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Office Address *</label>
              <input
                type="text"
                required
                value={businessAddress}
                onChange={(e) => setBusinessAddress(e.target.value)}
                placeholder="Banani Road 11, Dhaka-1213"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Create Portal Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Submit B2B Agency Application</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
