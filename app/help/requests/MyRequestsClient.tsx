'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileCheck,
  Search,
  Clock,
  CheckCircle2,
  AlertCircle,
  Star,
  Send,
  ArrowLeft,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';

export default function MyRequestsClient() {
  const [ticketQuery, setTicketQuery] = useState('');
  const [verifyPhone, setVerifyPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  // CSAT Rating state
  const [rating, setRating] = useState<number>(5);
  const [feedback, setFeedback] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingSuccess, setRatingSuccess] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketQuery.trim()) return;

    setLoading(true);
    setError(null);
    setTicket(null);

    try {
      const params = new URLSearchParams();
      if (verifyPhone.trim()) params.set('verify', verifyPhone.trim());

      const res = await fetch(`/api/help/requests/${encodeURIComponent(ticketQuery.trim())}?${params.toString()}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Request could not be found');
      }

      setTicket(data.ticket);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    setSubmittingRating(true);
    try {
      const res = await fetch(`/api/help/requests/${ticket.ticketNumber}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csatScore: rating,
          feedbackText: feedback,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRatingSuccess(true);
      } else {
        alert(data.error || 'Failed to submit rating');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSubmittingRating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full">Resolved</span>;
      case 'OPEN':
      case 'IN_PROGRESS':
        return <span className="bg-sky-100 text-sky-800 text-xs font-bold px-2.5 py-1 rounded-full">In Progress</span>;
      case 'WAITING_ON_CUSTOMER':
        return <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full">Action Required</span>;
      default:
        return <span className="bg-slate-100 text-slate-800 text-xs font-bold px-2.5 py-1 rounded-full">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div>
          <Link
            href="/help"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy font-semibold mb-3 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Help Centre
          </Link>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-navy text-white rounded-lg">
              <FileCheck className="w-5 h-5 text-orange" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-navy">Track Support Request</h1>
              <p className="text-xs text-slate-500">
                Check the real-time status of your support case, ticket change, or refund request.
              </p>
            </div>
          </div>
        </div>

        {/* Search Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <form onSubmit={handleSearch} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ticket Number or Booking PNR <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={ticketQuery}
                  onChange={(e) => setTicketQuery(e.target.value)}
                  placeholder="e.g. TCK-2026-0001 or HV-XXXX"
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Phone or Email (Optional Verification)
                </label>
                <input
                  type="text"
                  value={verifyPhone}
                  onChange={(e) => setVerifyPhone(e.target.value)}
                  placeholder="e.g. +8801711... or user@example.com"
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              {loading ? 'Searching...' : 'Track Request'}
            </button>
          </form>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Result Card */}
        {ticket && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-5">
            {/* Header */}
            <div className="bg-slate-50 p-5 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-navy">{ticket.ticketNumber}</span>
                  {getStatusBadge(ticket.status)}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-1">{ticket.subject}</h2>
                <span className="text-[11px] text-slate-400">
                  Category: {ticket.category} • Created: {new Date(ticket.createdAt).toLocaleString()}
                </span>
              </div>
              {ticket.bookingReference && (
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Linked Booking</span>
                  <p className="font-bold text-xs text-teal">{ticket.bookingReference}</p>
                </div>
              )}
            </div>

            {/* Content & Resolution Notes */}
            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Issue Description</h3>
                <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap leading-relaxed">
                  {ticket.description || 'No detailed description provided.'}
                </p>
              </div>

              {ticket.resolutionNotes && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Resolution Summary
                  </div>
                  <p className="text-xs text-emerald-950 leading-relaxed whitespace-pre-wrap">
                    {ticket.resolutionNotes}
                  </p>
                </div>
              )}

              {/* Timeline Events */}
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Request History</h3>
                <div className="space-y-2 border-l-2 border-slate-200 pl-4 ml-2">
                  {ticket.events && ticket.events.length > 0 ? (
                    ticket.events.map((ev: any) => (
                      <div key={ev.id} className="relative text-xs space-y-0.5">
                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-teal ring-4 ring-white" />
                        <span className="font-semibold text-slate-800">{ev.eventType.replace(/_/g, ' ')}</span>
                        {ev.notes && <p className="text-[11px] text-slate-600">{ev.notes}</p>}
                        <span className="text-[10px] text-slate-400 block">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400">No events logged yet.</p>
                  )}
                </div>
              </div>

              {/* CSAT Rating Submission */}
              {ticket.status === 'RESOLVED' && !ticket.hasSurveyResponse && !ratingSuccess && (
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <h4 className="text-xs font-bold text-navy">Rate Your Support Experience</h4>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Your real feedback helps us maintain high service standards across Bangladesh.
                  </p>
                  <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRating(s)}
                          className="p-1 text-slate-300 hover:text-amber-400 focus:outline-none"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              s <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-slate-700 ml-2">{rating} out of 5 stars</span>
                    </div>
                    <textarea
                      rows={2}
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Optional comments on response speed, clarity, or service..."
                      className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal"
                    />
                    <button
                      type="submit"
                      disabled={submittingRating}
                      className="px-4 py-1.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-lg transition"
                    >
                      {submittingRating ? 'Submitting...' : 'Submit Real Feedback'}
                    </button>
                  </form>
                </div>
              )}

              {(ticket.hasSurveyResponse || ratingSuccess) && (
                <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  <span>Thank you! Customer satisfaction rating has been recorded.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
