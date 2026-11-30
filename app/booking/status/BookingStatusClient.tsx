'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Printer,
  Download,
  Share2,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  PhoneCall,
  Loader2,
  FileText,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { APP_CONFIG } from '@/lib/constants';
import { ETicketModal } from '@/components/booking/ETicketModal';

export interface InitialBookingStatusData {
  bookingReference: string;
  bookingType?: string;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  ticketingStatus?: string;
  totalAmount: number;
  totalAmountPaisa?: number;
  taxAmount?: number;
  convenienceFee?: number;
  discountAmount?: number;
  currency?: string;
  status?: string;
  paymentStatus?: string;
  createdAt?: string;
  items?: any[];
  passengers?: any[];
  tickets?: any[];
  payments?: any[];
}

function mapServerStatusToUi(status?: string | null): string | null {
  if (!status) return null;
  const upper = status.toUpperCase();
  if (upper === 'PAID' || upper === 'CONFIRMED') return 'success';
  if (upper === 'FAILED') return 'failed';
  if (upper === 'CANCELLED') return 'cancelled';
  return null;
}

export function BookingStatusClient({
  initialBooking = null,
}: {
  initialBooking?: InitialBookingStatusData | null;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale, currency } = useTranslation();
  const isBn = locale === 'bn';

  const refParam = searchParams.get('ref') || searchParams.get('pnr') || '';
  const urlStatus = (searchParams.get('status') || 'pending').toLowerCase();
  const tranIdParam = searchParams.get('tran_id') || '';
  const reasonParam = searchParams.get('reason') || '';

  const resolvedInitialStatus =
    mapServerStatusToUi(initialBooking?.paymentStatus) ||
    mapServerStatusToUi(initialBooking?.status) ||
    urlStatus;

  const isInitiallyPending =
    resolvedInitialStatus === 'pending' || resolvedInitialStatus === 'unknown';

  const [currentStatus, setCurrentStatus] = useState<string>(resolvedInitialStatus);
  const [bookingData, setBookingData] = useState<any | null>(initialBooking);
  const [polling, setPolling] = useState<boolean>(isInitiallyPending);
  const [pollCount, setPollCount] = useState(0);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const pollCountRef = useRef(0);

  // Fetch status once if bookingData wasn't hydrated by SSR, and poll only while pending
  useEffect(() => {
    if (!refParam && !tranIdParam) return;
    if (!polling && bookingData) return;

    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const checkStatus = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(
          `/api/payments/status?ref=${encodeURIComponent(refParam)}&tran_id=${encodeURIComponent(tranIdParam)}`
        );
        const data = await res.json();
        if (cancelled) return;

        if (data.success) {
          if (data.booking) {
            setBookingData(data.booking);
          } else if (typeof data.totalAmount === 'number') {
            setBookingData((prev: any) => ({
              ...prev,
              bookingReference: data.bookingReference || refParam,
              totalAmount: data.totalAmount,
              currency: data.currency,
            }));
          }

          if (data.paymentStatus === 'PAID' || data.status === 'PAID') {
            setCurrentStatus('success');
            setPolling(false);
            if (interval) clearInterval(interval);
          } else if (data.paymentStatus === 'FAILED' || data.status === 'FAILED') {
            setCurrentStatus('failed');
            setPolling(false);
            if (interval) clearInterval(interval);
          } else if (data.paymentStatus === 'CANCELLED' || data.status === 'CANCELLED') {
            setCurrentStatus('cancelled');
            setPolling(false);
            if (interval) clearInterval(interval);
          }
        }
      } catch {
        // Keep polling on transient network glitches
      } finally {
        if (!cancelled) {
          pollCountRef.current += 1;
          setPollCount(pollCountRef.current);
          if (pollCountRef.current >= 25) {
            setPolling(false);
            if (interval) clearInterval(interval);
          }
        }
      }
    };

    checkStatus();

    if (polling) {
      interval = setInterval(checkStatus, 2500);
    }

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
    };
  }, [refParam, tranIdParam, polling]);

  const pnr = bookingData?.bookingReference || refParam || 'HV-PENDING';
  const resolvedAmount: number | null =
    bookingData != null
      ? bookingData.totalAmountPaisa && bookingData.totalAmountPaisa > 0
        ? Math.round(bookingData.totalAmountPaisa / 100)
        : typeof bookingData.totalAmount === 'number'
        ? bookingData.totalAmount
        : null
      : null;

  return (
    <div className="min-h-screen bg-brand-bg py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-6">
        
        {/* SUCCESS STATE */}
        {currentStatus === 'success' && (
          <div className="text-center space-y-5 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50/50">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
                {isBn ? 'পেমেন্ট সফল ও নিশ্চিত' : 'Payment Verified & Confirmed'}
              </span>
              <h1 className="text-2xl font-extrabold text-brand-navy mt-2">
                {isBn ? 'আপনার বুকিং সফল হয়েছে!' : 'Booking Confirmed!'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {isBn
                  ? 'আপনার ই-টিকেট ও রসিদ প্রস্তুত হয়েছে। একটি নিশ্চিতকরণ এসএমএস এবং ইমেইল পাঠানো হয়েছে।'
                  : 'Your payment was successfully validated via SSLCommerz. Confirmation details have been sent to your email.'}
              </p>
            </div>

            {/* PNR Box */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-left">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {isBn ? 'বুকিং রেফারেন্স (পিএনআর)' : 'Booking Reference (PNR)'}
                </p>
                <p className="text-lg font-black font-mono text-brand-navy">{pnr}</p>
                {tranIdParam && (
                  <p className="text-[10px] text-slate-400 font-mono">Gateway Tx: {tranIdParam}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {isBn ? 'মোট পরিশোধিত' : 'Total Paid'}
                </p>
                <p className="text-lg font-black text-brand-orange">
                  {resolvedAmount !== null ? (
                    formatPrice(resolvedAmount, currency, locale)
                  ) : (
                    <span
                      aria-label="Loading paid amount"
                      className="inline-block h-6 w-20 bg-slate-200 rounded animate-pulse align-middle"
                    />
                  )}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTicketModalOpen(true)}
                className="py-3 px-4 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all min-h-[44px] cursor-pointer"
              >
                <Download className="w-4 h-4 text-brand-orange" />
                <span>{isBn ? 'ই-টিকেট দেখুন ও ডাউনলোড' : 'Download E-Ticket'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-all min-h-[44px] cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                <span>{isBn ? 'রসিদ প্রিন্ট করুন' : 'Print Receipt'}</span>
              </button>
            </div>

            <ETicketModal
              isOpen={ticketModalOpen}
              onClose={() => setTicketModalOpen(false)}
              booking={
                bookingData || {
                  bookingReference: pnr,
                  bookingType: 'TRAVEL',
                  status: 'CONFIRMED',
                  totalAmount: resolvedAmount || 0,
                  payments: tranIdParam ? [{ transactionId: tranIdParam, method: 'SSLCOMMERZ' }] : [],
                }
              }
            />

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <Link
                href="/"
                className="font-bold text-brand-navy hover:underline flex items-center gap-1"
              >
                <span>{isBn ? 'হোম পেজে ফিরুন' : 'Return to Home'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <span className="flex items-center gap-1 text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" />
                <span>SSLCommerz 256-bit Verified</span>
              </span>
            </div>
          </div>
        )}

        {/* PENDING / UNKNOWN STATE WITH ACTIVE AUTO-POLLING */}
        {(currentStatus === 'pending' || currentStatus === 'unknown') && (
          <div className="text-center space-y-5 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-amber-50 text-brand-orange flex items-center justify-center mx-auto ring-8 ring-amber-50/50">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full">
                {isBn ? 'পেমেন্ট যাচাই করা হচ্ছে' : 'Verifying Transaction with Gateway'}
              </span>
              <h1 className="text-2xl font-extrabold text-brand-navy mt-2">
                {isBn ? 'অনুগ্রহ করে অপেক্ষা করুন...' : 'We are Verifying Your Payment'}
              </h1>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {isBn
                  ? 'আমরা এসএসএলকমার্স গেটওয়ের সাথে সরাসরি সার্ভার সংযোগে আপনার পেমেন্ট নিশ্চিত করছি। পৃষ্ঠাটি রিলোড করবেন না।'
                  : 'We are completing server-to-server validation with SSLCommerz. Please do not close or refresh this tab.'}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-600 flex items-center justify-between">
              <span>{isBn ? 'রেফারেন্স:' : 'Booking Ref:'} <strong>{pnr}</strong></span>
              <span className="text-emerald-600 font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Live Checking
              </span>
            </div>

            {pollCount >= 15 && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2 text-left">
                <div className="flex items-center gap-2 font-bold">
                  <PhoneCall className="w-4 h-4 text-brand-orange shrink-0" />
                  <span>{isBn ? 'পেমেন্ট বিলম্বিত হলে সহায়তা' : 'Delayed Gateway Confirmation?'}</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  {isBn
                    ? `আপনার ব্যাংক বা ওয়ালেট থেকে টাকা কাটা হয়ে থাকলে চিন্তা করবেন না। আমাদের ২৪/৭ সাপোর্ট হটলাইন ${APP_CONFIG.hotline}-এ যোগাযোগ করুন।`
                    : `If funds were deducted from your wallet or card, our system will finalize your ticket automatically. You may also contact our 24/7 hotline at ${APP_CONFIG.hotline}.`}
                </p>
              </div>
            )}
          </div>
        )}

        {/* FAILED STATE */}
        {currentStatus === 'failed' && (
          <div className="text-center space-y-5 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto ring-8 ring-rose-50/50">
              <XCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-3 py-1 rounded-full">
                {isBn ? 'পেমেন্ট সম্পন্ন হয়নি' : 'Transaction Declined / Failed'}
              </span>
              <h1 className="text-2xl font-extrabold text-brand-navy mt-2">
                {isBn ? 'পেমেন্ট ব্যর্থ হয়েছে' : 'Payment Could Not Be Completed'}
              </h1>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {reasonParam
                  ? decodeURIComponent(reasonParam)
                  : isBn
                  ? 'আপনার ব্যাংক অথবা মোবাইল ওয়ালেট থেকে লেনদেনটি বাতিল করা হয়েছে।'
                  : 'The transaction was declined by your bank or the gateway. Your card or wallet was not charged.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-1.5">
              <p className="text-slate-500">
                {isBn ? 'বুকিং রেফারেন্স:' : 'Booking Reference:'} <strong className="text-brand-navy font-mono">{pnr}</strong>
              </p>
              <p className="text-slate-500">
                {isBn ? 'পরামর্শ:' : 'Recommendation:'} {isBn ? 'অন্য কোনো পেমেন্ট মাধ্যম (বিকাশ, নগদ বা অন্য কার্ড) দিয়ে পুনরায় চেষ্টা করুন।' : 'Try another payment method such as bKash, Nagad, or another card.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => router.push('/booking')}
                className="flex-1 py-3 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isBn ? 'পুনরায় চেষ্টা করুন' : 'Retry Payment'}</span>
              </button>
              <Link
                href="/contact"
                className="flex-1 py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 min-h-[44px]"
              >
                <PhoneCall className="w-4 h-4 text-slate-400" />
                <span>{isBn ? 'সাহায্য নিন' : 'Contact Support'}</span>
              </Link>
            </div>
          </div>
        )}

        {/* CANCELLED STATE */}
        {currentStatus === 'cancelled' && (
          <div className="text-center space-y-5 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto ring-8 ring-slate-50">
              <AlertCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                {isBn ? 'পেমেন্ট বাতিল হয়েছে' : 'Transaction Cancelled'}
              </span>
              <h1 className="text-2xl font-extrabold text-brand-navy mt-2">
                {isBn ? 'পেমেন্ট বাতিল করা হয়েছে' : 'Payment Cancelled by User'}
              </h1>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {isBn
                  ? 'আপনি গেটওয়ে থেকে পেমেন্ট বাতিল করেছেন। আপনার সিট বা রুম এখনও সংরক্ষিত রয়েছে।'
                  : 'You cancelled the payment at the gateway. Your held inventory is still reserved for you.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push('/booking')}
              className="w-full py-3.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isBn ? 'পেমেন্ট সম্পন্ন করতে ফিরে যান' : 'Return to Checkout & Complete Payment'}</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default BookingStatusClient;
