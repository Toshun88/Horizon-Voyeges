'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Building2,
  CreditCard,
  Headphones,
  FileSpreadsheet,
  Check,
  Send,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';

export function CorporateClient() {
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [monthlySpend, setMonthlySpend] = useState('BDT 500,000 - 1,500,000');
  const [employeeCount, setEmployeeCount] = useState('50 - 200');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactPerson,
          email: workEmail,
          phone,
          type: 'CORPORATE',
          details: `Corporate Account Request: Company: ${companyName} | Est. Spend: ${monthlySpend} | Employees: ${employeeCount} | Notes: ${notes}`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.message || 'Failed to submit corporate request');
      }
    } catch (err) {
      setError('Network error submitting form');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Hero */}
      <div className="bg-brand-navy text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange/20 text-brand-orange text-xs font-bold uppercase tracking-wider mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Horizon Corporate Solutions</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight">
            Seamless Corporate Travel & Expense Management
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Empower your organization with centralized billing, credit line facilities, automated tax-compliant invoices, and a dedicated 24/7 key account executive.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Corporate Perks */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: CreditCard,
                  title: '30-Day Credit Line',
                  desc: 'Interest-free credit facility with bi-weekly consolidated billing for approved corporate partners.',
                },
                {
                  icon: Headphones,
                  title: 'Dedicated Account Manager',
                  desc: 'Direct hotline to your designated corporate ticketing specialist in Dhaka for instantaneous changes.',
                },
                {
                  icon: FileSpreadsheet,
                  title: 'Automated VAT Invoices',
                  desc: 'NBR-compliant 6.3 VAT chalans and real-time expense reporting categorized by employee department.',
                },
                {
                  icon: Sparkles,
                  title: 'Special Corporate Fares',
                  desc: 'Discounted negotiated corporate contract rates on Biman, Emirates, Singapore Airlines, and US-Bangla.',
                },
              ].map((perk, i) => {
                const Icon = perk.icon;
                return (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-brand-orange mb-3">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{perk.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{perk.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-bold text-brand-navy text-sm">
                Trusted by 120+ Enterprises in Bangladesh
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                From leading garments exporters in Narayanganj and Chattogram to technology startups in Gulshan and financial institutions, Horizon Voyages powers business travel nationwide.
              </p>
            </div>
          </div>

          {/* Request Form */}
          <div className="lg:col-span-5 sticky top-24">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-5">
              <div>
                <span className="text-xs font-bold text-brand-orange uppercase tracking-wider block">
                  Enterprise Onboarding
                </span>
                <h3 className="text-xl font-extrabold text-brand-navy mt-0.5">
                  Request a Corporate Account
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Our corporate relations manager will contact you with a customized service level agreement.
                </p>
              </div>

              {success ? (
                <div className="py-8 text-center space-y-3 bg-emerald-50 rounded-2xl p-6 border border-emerald-200 animate-in zoom-in-95">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6 stroke-[3]" />
                  </div>
                  <h4 className="font-extrabold text-slate-900 text-base">Corporate Request Submitted!</h4>
                  <p className="text-xs text-slate-600">
                    Thank you. Our Corporate Enterprise Desk has received your inquiry for <strong>{companyName}</strong> and will schedule a demo meeting within 1 business day.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Company / Organization Name *</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Apex Holdings Ltd."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person *</label>
                      <input
                        type="text"
                        required
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="e.g. Tanvir Ahmed"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Official Work Email *</label>
                      <input
                        type="email"
                        required
                        value={workEmail}
                        onChange={(e) => setWorkEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Direct Mobile Phone *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1819 123456"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Monthly Budget</label>
                      <select
                        value={monthlySpend}
                        onChange={(e) => setMonthlySpend(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-slate-50"
                      >
                        <option value="Under BDT 500k">Under BDT 500k</option>
                        <option value="BDT 500k - 1.5M">BDT 500k - 1.5M</option>
                        <option value="BDT 1.5M - 5M">BDT 1.5M - 5M</option>
                        <option value="Above BDT 5M">Above BDT 5M</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Employees</label>
                      <select
                        value={employeeCount}
                        onChange={(e) => setEmployeeCount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-slate-50"
                      >
                        <option value="10 - 50">10 - 50 Employees</option>
                        <option value="50 - 200">50 - 200 Employees</option>
                        <option value="200+">200+ Enterprise</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Submitting Application...' : 'Request Corporate Desk Setup'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CorporateClient;
