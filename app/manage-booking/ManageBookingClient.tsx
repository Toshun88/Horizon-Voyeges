'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  CheckCircle,
  Clock,
  Printer,
  Download,
  AlertCircle,
  ShieldCheck,
  Calendar,
  Share2,
  XCircle,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { APP_CONFIG } from '@/lib/constants';
import { ETicketModal } from '@/components/booking/ETicketModal';

export function ManageBookingClient() {
  const searchParams = useSearchParams();
  const { currency, locale } = useTranslation();

  const refParam = searchParams.get('ref') || '';
  const emailParam = searchParams.get('email') || '';

  const [bookingRef, setBookingRef] = useState(refParam || 'HV-894210');
  const [emailOrPhone, setEmailOrPhone] = useState(emailParam || 'traveler@horizonvoyages.com');
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Change of travel plan');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelMsg, setCancelMsg] = useState('');
  const [cancelErr, setCancelErr] = useState('');

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!bookingRef || !emailOrPhone) {
      setError('Please provide both Booking Reference and your email or phone.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/bookings/lookup?ref=${encodeURIComponent(bookingRef.trim())}&contact=${encodeURIComponent(emailOrPhone.trim())}`);
      const data = await res.json();

      if (data.success && data.booking) {
        setBooking(data.booking);
      } else {
        setError(data.message || 'No matching booking found. Please check your reference number.');
        setBooking(null);
      }
    } catch (err) {
      setError('Failed to connect to booking database.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!booking || cancelLoading) return;
    setCancelLoading(true);
    setCancelErr('');
    try {
      const res = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: booking.bookingReference,
          contact: emailOrPhone,
          reason: cancelReason,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCancelMsg(data.refund?.message || 'Booking cancelled successfully.');
        await handleLookup();
        setTimeout(() => {
          setCancelModalOpen(false);
          setCancelMsg('');
        }, 2500);
      } else {
        setCancelErr(data.error || 'Could not process cancellation.');
      }
    } catch {
      setCancelErr('Network error while cancelling booking.');
    } finally {
      setCancelLoading(false);
    }
  };

  useEffect(() => {
    if (refParam && emailParam) {
      handleLookup();
    }
  }, [refParam, emailParam]);

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      <div className="bg-brand-navy text-white py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider">
            Official Self-Service Portal
          </span>
          <h1 className="text-3xl font-extrabold text-white">
            Manage & Track Your Booking
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto">
            Retrieve your confirmed air tickets, hotel vouchers, print official receipts, or request cancellation.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Lookup Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-4">
          <form onSubmit={handleLookup} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Booking Reference (PNR) *
                </label>
                <input
                  type="text"
                  required
                  value={bookingRef}
                  onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
                  placeholder="e.g. HV-894210"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email or Mobile Number *
                </label>
                <input
                  type="text"
                  required
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  placeholder="e.g. traveler@horizonvoyages.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-600 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Searching Database...' : 'Find My Booking'}</span>
            </button>
          </form>
        </div>

        {/* Found Booking Card */}
        {booking && (
          <div className="mt-8 bg-white rounded-3xl border border-slate-200 shadow-float overflow-hidden animate-in fade-in space-y-6">
            <div className="bg-brand-navy text-white p-6 sm:p-8 flex items-center justify-between border-b-4 border-brand-orange">
              <div>
                <span className="text-[10px] text-slate-300 uppercase tracking-wider block">
                  Status: {booking.status}
                </span>
                <h3 className="font-bold text-xl sm:text-2xl mt-0.5">
                  {booking.items[0]?.title || 'Confirmed Booking'}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Guest: {booking.guestName} &bull; Ref: <span className="font-mono text-brand-orange font-bold">{booking.bookingReference}</span>
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-300 block">Total Amount</span>
                <span className="text-xl sm:text-2xl font-extrabold text-brand-orange">
                  {formatPrice(booking.totalAmount, currency, locale)}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-slate-100 pb-4">
                <div>
                  <span className="text-slate-400 block uppercase text-[10px]">Booking Date</span>
                  <strong className="text-slate-800">{new Date(booking.createdAt).toLocaleDateString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[10px]">Contact Email</span>
                  <strong className="text-slate-800">{booking.guestEmail}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[10px]">Mobile Phone</span>
                  <strong className="text-slate-800">{booking.guestPhone}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[10px]">Category</span>
                  <strong className="text-brand-teal font-extrabold">{booking.bookingType}</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTicketModalOpen(true)}
                    className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download E-Ticket</span>
                  </button>

                  <button
                    onClick={() => window.print()}
                    className="px-5 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print E-Ticket / Receipt</span>
                  </button>

                  {!['CANCELLED', 'VOIDED', 'REFUNDED'].includes(booking.status) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelErr('');
                        setCancelMsg('');
                        setCancelModalOpen(true);
                      }}
                      className="px-5 py-2.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>
                        {booking.status === 'PAID' || booking.status === 'CONFIRMED'
                          ? 'Cancel & Refund'
                          : 'Cancel Booking'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-brand-teal" />
                  <span>Licensed under CAAB &bull; 24/7 Hotline {APP_CONFIG.hotline}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <ETicketModal
          isOpen={ticketModalOpen}
          onClose={() => setTicketModalOpen(false)}
          booking={booking}
        />

        {cancelModalOpen && booking && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="font-extrabold text-lg text-brand-navy">
                Cancel Booking &amp; Request Refund
              </h3>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="text-slate-600">
                  PNR: <strong className="font-mono text-brand-navy">{booking.bookingReference}</strong> &bull; Status:{' '}
                  <strong>{booking.status}</strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  {booking.payments?.some((p: any) => p.status === 'PAID')
                    ? 'Online paid ticket: Policy refund will be processed automatically with a Credit Note.'
                    : 'Pending reservation hold: Cancels immediately with ৳0 charge.'}
                </p>
              </div>

              {cancelErr && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{cancelErr}</span>
                </div>
              )}

              {cancelMsg ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{cancelMsg}</span>
                </div>
              ) : (
                <>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="Change of travel plan">Change of travel plan</option>
                    <option value="Flight / Bus schedule change">Flight / Bus schedule change</option>
                    <option value="Medical emergency">Medical emergency</option>
                    <option value="Booked by mistake / Duplicate booking">Booked by mistake / Duplicate booking</option>
                  </select>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      disabled={cancelLoading}
                      onClick={() => setCancelModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Keep Booking
                    </button>
                    <button
                      type="button"
                      disabled={cancelLoading}
                      onClick={handleConfirmCancel}
                      className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {cancelLoading ? 'Processing...' : 'Confirm Cancellation'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageBookingClient;
