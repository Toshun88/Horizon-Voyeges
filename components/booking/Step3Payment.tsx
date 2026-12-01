'use client';

import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Building,
  ShieldCheck,
  Check,
  AlertCircle,
  Loader2,
  ChevronLeft,
  Lock,
  Train,
  MapPin,
  Clock,
  Landmark,
  Phone,
  Smartphone,
  ExternalLink,
  Percent,
} from 'lucide-react';
import { useBookingStore } from '@/store/bookingStore';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import {
  getEnabledPaymentChannels,
  calculateChannelFeePaisa,
  PaymentChannelConfig,
  PaymentChannelGroup,
} from '@/lib/payments/channelsConfig';
import { calculateBookingPricing } from '@/services/payments/feeCalculator';
import { OFFICE_PAYMENT_CONFIG } from '@/lib/payments/officeConfig';

export function Step3Payment({
  onBack,
  onSuccess,
}: {
  onBack: () => void;
  onSuccess: (booking: any) => void;
  }) {
  const {
    bookingType,
    item,
    travelers,
    contact,
    promoCode,
    discountAmount,
    insuranceSelected,
    insuranceAmount,
    setConfirmedBooking,
    paymentMethod,
    setPaymentMethod,
  } = useBookingStore();

  const { currency, locale } = useTranslation();
  const isBn = locale === 'bn';
  const isGroupTour = Boolean(item?.isGroupTour);

  // Load configured payment channels
  const channels = useMemo(() => getEnabledPaymentChannels(), []);
  const [selectedChannelId, setSelectedChannelId] = useState<string>(
    isGroupTour ? 'office' : paymentMethod?.toLowerCase() || 'bkash'
  );
  const [selectedGroup, setSelectedGroup] = useState<PaymentChannelGroup | 'OFFICE'>(
    isGroupTour ? 'OFFICE' : 'MOBILE_BANKING'
  );
  const [isEmiSelected, setIsEmiSelected] = useState(false);
  const [emiTenure, setEmiTenure] = useState<number>(6);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (isGroupTour) {
      setSelectedGroup('OFFICE');
      setSelectedChannelId('office');
      if (paymentMethod !== 'OFFICE') {
        setPaymentMethod('OFFICE');
      }
    }
  }, [isGroupTour, paymentMethod, setPaymentMethod]);

  // Selected channel object
  const currentChannel: PaymentChannelConfig | undefined = useMemo(() => {
    return channels.find((c) => c.id === selectedChannelId) || channels[0];
  }, [channels, selectedChannelId]);

  const {
    baseAmount,
    taxAmount,
    subtotal,
    waiveGatewayFee,
  } = calculateBookingPricing(bookingType, item, travelers.length);
  const currentInsurance = insuranceSelected ? insuranceAmount * travelers.length : 0;
  const subtotalPaisa = Math.round(subtotal * 100);

  // Dynamic gateway fee computation (0 for Offline/Office or Train where only ৳20/ticket applies)
  const isOffice = selectedGroup === 'OFFICE' || selectedChannelId === 'office';
  const gatewayFeePaisa =
    isOffice || waiveGatewayFee || !currentChannel
      ? 0
      : calculateChannelFeePaisa(subtotalPaisa, currentChannel);
  const gatewayFeeBDT = Math.round(gatewayFeePaisa / 100);

  const finalTotal = Math.max(0, subtotal + gatewayFeeBDT + currentInsurance - discountAmount);

  const handleSelectChannel = (channel: PaymentChannelConfig) => {
    setSelectedChannelId(channel.id);
    setSelectedGroup(channel.group);
    setPaymentMethod(channel.id.toUpperCase() as any);
    setErrorMsg('');
  };

  const handleSelectOffice = () => {
    setSelectedGroup('OFFICE');
    setSelectedChannelId('office');
    setPaymentMethod('OFFICE');
    setErrorMsg('');
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    setErrorMsg('');

    try {
      // 1. Create or persist booking in database
      const bookRes = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingType,
          item,
          travelers,
          contact,
          totalAmount: finalTotal,
          discountAmount,
          taxAmount,
          convenienceFee: gatewayFeeBDT,
          promoCodeApplied: promoCode || null,
          paymentMethod: isOffice ? 'OFFICE' : (currentChannel?.id.toUpperCase() || 'SSLCOMMERZ'),
          currency,
        }),
      });

      const bookData = await bookRes.json();
      if (!bookRes.ok || !bookData.success) {
        throw new Error(bookData.error || 'Failed to initialize booking');
      }

      const createdBooking = bookData.booking;

      // 2. If Pay at Office / Counter option, booking is on hold; complete directly
      if (isOffice) {
        setConfirmedBooking(createdBooking);
        onSuccess(createdBooking);
        return;
      }

      // 3. Initiate SSLCommerz digital payment session
      const initRes = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: createdBooking.bookingReference,
          bookingId: createdBooking.id,
          amount: finalTotal,
          currency,
          method: currentChannel?.id.toUpperCase() || 'SSLCOMMERZ',
          channelCode: currentChannel?.id || 'sslcommerz',
          productType: bookingType,
          customerPhone: contact.phone || undefined,
          customerEmail: contact.email || undefined,
          emiSelected: isEmiSelected,
          emiTenureMonths: isEmiSelected ? emiTenure : undefined,
        }),
      });

      const payData = await initRes.json();
      if (!payData.success) {
        throw new Error(payData.message || 'Payment initiation failed. Please select another method.');
      }

      // 4. Handle Redirection to SSLCommerz Hosted Payment Page
      if (payData.redirectUrl) {
        window.location.href = payData.redirectUrl;
        return;
      }

      // If mock payment completed without redirect URL
      if (createdBooking.status === 'CONFIRMED' || payData.status === 'PAID') {
        setConfirmedBooking(createdBooking);
        onSuccess(createdBooking);
        return;
      }

      // Polling fallback
      window.location.href = `/booking/status?ref=${createdBooking.bookingReference}&status=pending`;
    } catch (err: any) {
      console.error('[Step3Payment] Checkout error:', err);
      setErrorMsg(err.message || 'Unable to proceed to payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Train Honesty & Mode Notice */}
      {bookingType === 'TRAIN' && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-1.5 animate-in fade-in">
          <div className="flex items-center gap-2 font-bold text-emerald-900">
            <Train className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{isBn ? 'অনুমোদিত বাংলাদেশ রেলওয়ে কনসিয়ার্জ টিকিটিং' : 'Authorized Bangladesh Railway Concierge Ticketing'}</span>
          </div>
          <p className="leading-relaxed text-emerald-800">
            {isBn
              ? 'রেলওয়ের নিয়মাবলী অনুযায়ী আপনার পেমেন্ট কনসিয়ার্জ টিকিট ইস্যু করার নিশ্চয়তা প্রদান করে। আপনি অবিলম্বে অফিসিয়াল রিসিপ্ট পাবেন এবং আমাদের অনুমোদিত কাউন্টার টিম আপনার আসন চূড়ান্ত করবে।'
              : 'In accordance with Bangladesh Railway protocols, your payment secures our concierge ticket issuance service. You will receive an official Booking Receipt immediately, and our certified agent confirms your seat allocation with Bangladesh Railway.'}
          </p>
        </div>
      )}

      {/* Payment Security Banner */}
      <div className="flex items-center justify-between p-3.5 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-blue-500/10 border border-emerald-500/20 rounded-xl text-xs text-slate-700">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            {isBn
              ? 'এসএসএলকমার্স দ্বারা সুরক্ষিত ২৫৬-বিট পিসিআই-ডিএসএস পেমেন্ট গেটওয়ে।'
              : '256-Bit SSL Encrypted via SSLCommerz PCI-DSS Level 1 Certified Gateway.'}
          </span>
        </div>
        <span className="font-mono text-[11px] text-emerald-800 font-semibold uppercase tracking-wider">
          PCI-DSS Level 1
        </span>
      </div>

      {/* Main Payment Selection Card */}
      <form onSubmit={handlePay} className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
            {isBn ? 'পেমেন্ট মেথড নির্বাচন করুন' : 'Select Payment Method'}
          </h3>
          <span className="text-xs text-slate-400">
            {isBn ? 'তাত্ক্ষণিক ও নিরাপদ' : 'Instant & Bank Secured'}
          </span>
        </div>

        {/* Group Tour Offline Cash Notice */}
        {isGroupTour && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <Landmark className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {isBn
                  ? 'গ্রুপ ট্যুর পেমেন্ট — শুধুমাত্র অফলাইন ক্যাশ (০% ফি)'
                  : 'Group Tour Settlement — Offline Cash Payment Only (0% Online Fee)'}
              </span>
            </div>
            <p className="leading-relaxed text-emerald-800">
              {isBn
                ? 'গ্রুপ ও র‍্যাগ ট্যুরের সম্পূর্ণ টাকা অফিসে অথবা যাত্রার পূর্বে আমাদের কো-অর্ডিনেটরের কাছে নগদে পরিশোধ করতে হবে।'
                : 'Group tours are confirmed with a reservation hold and paid strictly offline in cash at our office counter or via cash receipt upon group settlement.'}
            </p>
          </div>
        )}

        {/* Channel Categories / Tabs */}
        <div className="flex overflow-x-auto no-scrollbar gap-1.5 sm:gap-2 border-b border-slate-100 pb-3 sm:flex-wrap">
          {(isGroupTour
            ? [{ id: 'OFFICE', label: isBn ? 'অফলাইন ক্যাশ পেমেন্ট (০% ফি)' : 'Offline Cash Payment (Pay at Office)', icon: Landmark }]
            : [
                { id: 'MOBILE_BANKING', label: isBn ? 'মোবাইল ব্যাংকিং (MFS)' : 'Mobile Banking', icon: Smartphone },
                { id: 'CARDS', label: isBn ? 'কার্ড (ডেবিট/ক্রেডিট)' : 'Debit & Credit Cards', icon: CreditCard },
                { id: 'INTERNET_BANKING', label: isBn ? 'ইন্টারনেট ব্যাংকিং' : 'Internet Banking', icon: Building },
                { id: 'EMI', label: isBn ? 'ইএমআই (কিস্তি)' : 'EMI (Installments)', icon: Percent },
                { id: 'OFFICE', label: isBn ? 'অফিস / ব্যাংক ক্যাশ' : 'Pay at Office', icon: Landmark },
              ]
          ).map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedGroup === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (cat.id === 'OFFICE') {
                    handleSelectOffice();
                  } else {
                    const firstInCat = channels.find((c) => c.group === cat.id);
                    if (firstInCat) {
                      handleSelectChannel(firstInCat);
                    } else {
                      setSelectedGroup(cat.id as PaymentChannelGroup);
                    }
                  }
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all min-h-[40px] ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Channels Grid */}
        {selectedGroup !== 'OFFICE' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {channels
              .filter((c) => (selectedGroup === 'EMI' ? c.emiAvailable : c.group === selectedGroup))
              .map((c) => {
                const isSelected = selectedChannelId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectChannel(c)}
                    className={`relative p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between min-h-[90px] ${
                      isSelected
                        ? 'border-brand-orange bg-amber-50/40 ring-2 ring-brand-orange/20 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                        {isSelected && <Check className="w-4 h-4 text-brand-orange" />}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {isBn ? c.descriptionBn : c.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 pt-1 border-t border-slate-100">
                      <span>{c.feePercent > 0 ? `${c.feePercent}% Fee` : 'No Extra Fee'}</span>
                      {c.badgeText && (
                        <span className="bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded text-[9px]">
                          {isBn ? c.badgeTextBn : c.badgeText}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
          </div>
        )}

        {/* EMI Configuration Card if EMI is selected */}
        {selectedGroup === 'EMI' && (
          <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-xs space-y-3">
            <div className="flex items-center justify-between font-bold text-purple-900">
              <span className="flex items-center gap-1.5">
                <Percent className="w-4 h-4 text-purple-700" />
                <span>0% EMI Available on Leading Credit Cards</span>
              </span>
              <span className="text-[11px] text-purple-700 font-medium">Min: BDT 5,000</span>
            </div>
            <p className="text-purple-800">
              Select your preferred installment tenure. Available for City Bank, BRAC Bank, EBL, SCB, DBBL, and Prime Bank credit cards via SSLCommerz.
            </p>
            <div className="flex items-center gap-3">
              {[3, 6, 9, 12].map((months) => (
                <button
                  key={months}
                  type="button"
                  onClick={() => {
                    setIsEmiSelected(true);
                    setEmiTenure(months);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                    emiTenure === months
                      ? 'bg-purple-700 text-white border-purple-700 shadow-sm'
                      : 'bg-white text-purple-900 border-purple-300 hover:bg-purple-100'
                  }`}
                >
                  {months} {isBn ? 'মাস' : 'Months'} (~{formatPrice(Math.round(finalTotal / months), currency, locale)}/mo)
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Pay at Office / Counter / Direct Bank Deposit */}
        {selectedGroup === 'OFFICE' && (
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Landmark className="w-4 h-4 text-emerald-700" />
              <span>{isBn ? 'অফিস কাউন্টার অথবা ব্যাংক ডিপোজিট (০% চার্জ)' : 'Offline Office / Direct Bank Payment Option (0% Charge)'}</span>
            </div>

            <p className="leading-relaxed">
              Your ticket reservation will be held for <strong>{OFFICE_PAYMENT_CONFIG.deadlineHours} hours</strong>. You may pay at our counter or deposit directly into any of our verified corporate bank accounts.
            </p>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <span><strong>Counter:</strong> {OFFICE_PAYMENT_CONFIG.counterAddress} ({OFFICE_PAYMENT_CONFIG.counterHours})</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                <span><strong>Helpline & WhatsApp:</strong> {OFFICE_PAYMENT_CONFIG.hotline}</span>
              </div>
            </div>

            <div className="pt-2">
              <span className="font-bold text-slate-900 block mb-1.5">Official Corporate Bank Accounts:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                {OFFICE_PAYMENT_CONFIG.bankAccounts.map((b) => (
                  <div key={b.bankName} className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <p className="font-bold text-slate-900">{b.bankName}</p>
                    <p className="font-mono text-slate-700">{b.accountNumber}</p>
                    <p className="text-[10px] text-slate-400">{b.accountName}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Security & Data Privacy Notice */}
        {selectedGroup !== 'OFFICE' && (
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isBn
                ? 'আপনার পিন, ওটিপি বা কার্ডের তথ্য সম্পূর্ণ গোপন ও সুরক্ষিত থাকে। পেমেন্ট কনফার্মেশনের জন্য আপনাকে এসএসএলকমার্সের অফিসিয়াল ব্যাংকিং গেটওয়েতে পাঠানো হবে।'
                : 'Card numbers, MFS PINs, and OTPs are entered directly on SSLCommerz PCI-DSS certified gateway. Horizon Voyages never stores or has access to your sensitive banking credentials.'}
            </p>
          </div>
        )}

        {/* Error Notification */}
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Transparent Price Summary Row */}
        <div className="p-4 bg-slate-50 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3">
          <div className="space-y-1 text-slate-600">
            <div>
              <span>Fare & Taxes: {formatPrice(subtotal, currency, locale)}</span>
              {gatewayFeeBDT > 0 && (
                <>
                  <span className="mx-2">&bull;</span>
                  <span>Gateway Fee: {formatPrice(gatewayFeeBDT, currency, locale)}</span>
                </>
              )}
              {discountAmount > 0 && (
                <>
                  <span className="mx-2">&bull;</span>
                  <span className="text-emerald-600 font-semibold">Promo: -{formatPrice(discountAmount, currency, locale)}</span>
                </>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              Method: <strong>{isOffice ? 'Pay at Office' : (currentChannel?.name || 'SSLCommerz')}</strong>
            </div>
          </div>
          <div className="font-extrabold text-brand-orange text-lg text-right">
            Total: {formatPrice(finalTotal, currency, locale)}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 min-h-[44px]"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{isBn ? 'পূর্ববর্তী' : 'Back'}</span>
          </button>

          <button
            type="submit"
            disabled={processing}
            className="px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all active:scale-95 min-h-[44px]"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isBn ? 'পেমেন্ট প্রক্রিয়াধীন...' : 'Processing Payment...'}</span>
              </>
            ) : isOffice ? (
              <span>{isBn ? 'অফলাইন বুকিং কনফার্ম করুন' : 'Confirm Offline Reservation'}</span>
            ) : (
              <span className="flex items-center gap-1.5">
                <span>{isBn ? 'পেমেন্ট করুন' : 'Pay'} {formatPrice(finalTotal, currency, locale)}</span>
                <ExternalLink className="w-3.5 h-3.5 ml-1 opacity-80" />
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Step3Payment;
