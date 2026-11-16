'use client';

import React, { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Clock,
  Send,
  Check,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';

export function ContactClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Query');
  const [message, setMessage] = useState('');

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
          name,
          email,
          phone,
          type: 'GENERAL',
          details: `Subject: ${subject} | Message: ${message}`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccess(true);
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
      } else {
        setError(data.message || 'Failed to submit inquiry');
      }
    } catch (err) {
      setError('Network error submitting your message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      <div className="bg-brand-navy text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider block mb-1">
            24/7 Traveler Care
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            We Are Here to Assist Your Journey
          </h1>
          <p className="text-slate-300 text-sm mt-2 max-w-xl">
            Reach out via phone hotline, WhatsApp, email, or visit our central Dhaka headquarters.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Details & Map Card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
              <h2 className="text-lg font-bold text-brand-navy">Head Office & Support Channels</h2>

              <div className="space-y-4 text-xs text-slate-700">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 text-brand-orange flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block mb-0.5">Corporate Headquarters</strong>
                    <p className="text-slate-500 leading-relaxed">{APP_CONFIG.officeAddress}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block mb-0.5">24/7 Telephone Hotline</strong>
                    <p className="text-slate-700 font-bold">{APP_CONFIG.hotline}</p>
                    <span className="text-[10px] text-slate-400">Toll-free across all BD operators</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block mb-0.5">WhatsApp Concierge</strong>
                    <a
                      href={APP_CONFIG.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 font-bold hover:underline"
                    >
                      {APP_CONFIG.whatsappNumber} (Chat Now &rarr;)
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block mb-0.5">Official Inquiries</strong>
                    <p className="text-slate-600">{APP_CONFIG.supportEmail}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Location Placeholder Map */}
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm relative h-64 flex items-center justify-center">
              <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#0B2545_1px,transparent_1px)] [background-size:16px_16px]" />
              <div className="relative z-10 text-center p-6 bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-lg max-w-xs">
                <MapPin className="w-8 h-8 text-brand-orange mx-auto mb-1 animate-bounce" />
                <h4 className="font-bold text-sm text-brand-navy">Gulshan Head Office</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Level 9, Crystal Palace, Gulshan 1, Dhaka</p>
                <span className="inline-block mt-2 px-2.5 py-1 bg-brand-navy text-white text-[10px] font-bold rounded-lg">
                  Open 9:00 AM - 8:00 PM
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-brand-navy">
                  Send a Message to Support
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  We reply to email messages within 30 minutes during business hours.
                </p>
              </div>

              {success ? (
                <div className="py-8 text-center space-y-3 bg-emerald-50 rounded-2xl p-6 border border-emerald-200 animate-in zoom-in-95">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6 stroke-[3]" />
                  </div>
                  <h4 className="font-extrabold text-slate-900 text-base">Message Sent Successfully!</h4>
                  <p className="text-xs text-slate-600">
                    Thank you. Ticket ID <strong>#HV-{Date.now().toString().slice(-5)}</strong> has been opened and assigned to our Dhaka traveler support team.
                  </p>
                  <button
                    onClick={() => setSuccess(false)}
                    className="px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-bold"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Tanvir Ahmed"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+8801819123456"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Topic / Subject *</label>
                      <select
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                      >
                        <option value="Flight Date Change">Flight Date Change / Modification</option>
                        <option value="Refund & Cancellation">Refund & Cancellation Request</option>
                        <option value="Hotel Voucher Issue">Hotel Voucher / Room Confirmation</option>
                        <option value="Visa Application Query">Visa Application Consultation</option>
                        <option value="General Query">General Inquiry / Feedback</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">How can we help? *</label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Please include your booking reference (PNR) if you have an active booking..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Sending Message...' : 'Submit Message'}</span>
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

export default ContactClient;
