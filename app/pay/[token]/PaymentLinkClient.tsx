'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  ExternalLink,
  Lock,
  ArrowRight,
  Receipt,
  User,
  Phone,
  Mail,
  Calendar,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { getEnabledPaymentChannels, ALL_PAYMENT_CHANNELS } from '@/lib/payments/channelsConfig';

export function PaymentLinkClient({ link }: { link: any }) {
  const { currency, locale } = useTranslation();
  const isBn = locale === 'bn';

  const channels = getEnabledPaymentChannels();
  const [selectedChannel, setSelectedChannel] = useState<string>('bkash');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const amountBDT = link.amountPaisa / 100;
  const isExpired = link.status === 'EXPIRED' || new Date() > new Date(link.expiresAt);
  const isPaid = link.status === 'PAID';

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired || isPaid) return;

    setProcessing(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: link.booking?.bookingReference || `LINK-${link.linkToken.slice(0, 10)}`,
          bookingId: link.bookingId || undefined,
          amount: amountBDT,
          currency: link.currency || 'BDT',
          method: selectedChannel.toUpperCase(),
          channelCode: selectedChannel,
          productType: link.booking?.bookingType || 'CUSTOM_SERVICE',
          customerPhone: link.customerPhone,
          customerEmail: link.customerEmail,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Payment initiation failed.');
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        window.location.href = `/booking/status?ref=${link.booking?.bookingReference || link.linkToken}&status=success`;
      }
    } catch (err: any) {
      console.error('[PaymentLinkClient] Pay error:', err);
      setErrorMsg(err.message || 'Payment processing error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 text-white text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-400 mb-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Horizon Voyages Secure Checkout</span>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">Official Payment Request</h1>
          <p className="text-xs text-slate-300 mt-1">
            SSLCommerz 256-Bit Encrypted Payment
          </p>
        </div>

        {/* Status Banners */}
        {isPaid && (
          <div className="p-4 bg-emerald-50 border-b border-emerald-100 flex items-center gap-3 text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-xs font-semibold">
              This invoice has already been paid in full. Thank you!
            </div>
          </div>
        )}

        {isExpired && !isPaid && (
          <div className="p-4 bg-rose-50 border-b border-rose-100 flex items-center gap-3 text-rose-800">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div className="text-xs font-semibold">
              This payment link has expired. Please contact support or staff to request a new link.
            </div>
          </div>
        )}

        {/* Invoice Summary */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-slate-900 text-base">{link.title}</h2>
              {link.description && (
                <p className="text-xs text-slate-500 mt-0.5">{link.description}</p>
              )}
              {link.booking && (
                <div className="mt-1 font-mono text-[11px] text-brand-orange font-semibold">
                  Booking Ref: {link.booking.bookingReference}
                </div>
              )}
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Due</span>
              <span className="text-2xl font-black text-brand-orange">
                {formatPrice(amountBDT, currency, locale)}
              </span>
            </div>
          </div>

          {/* Customer Details */}
          <div className="p-3.5 bg-slate-50 rounded-xl space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span><strong>Customer:</strong> {link.customerName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span><strong>Phone:</strong> {link.customerPhone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span><strong>Email:</strong> {link.customerEmail}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Expires: {new Date(link.expiresAt).toLocaleString()}</span>
            </div>
          </div>

          {/* Payment Method Selector if active */}
          {!isPaid && !isExpired && (
            <form onSubmit={handlePay} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Select Payment Option
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {channels.slice(0, 6).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedChannel(c.id)}
                      className={`p-3 rounded-xl border text-left text-xs transition-all flex items-center justify-between ${
                        selectedChannel === c.id
                          ? 'border-brand-orange bg-amber-50/50 font-bold text-slate-900 ring-2 ring-brand-orange/20'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span>{c.name}</span>
                      {selectedChannel === c.id && (
                        <div className="w-2 h-2 rounded-full bg-brand-orange" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-2 text-[11px] text-slate-500">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Zero stored credentials. Verified by SSLCommerz PCI-DSS Gateway.</span>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting to Gateway...</span>
                  </>
                ) : (
                  <>
                    <span>Pay {formatPrice(amountBDT, currency, locale)} via {ALL_PAYMENT_CHANNELS[selectedChannel]?.name || 'SSLCommerz'}</span>
                    <ExternalLink className="w-4 h-4 opacity-80" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Return Home Link */}
          <div className="text-center pt-2">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              &larr; Back to Horizon Voyages Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
