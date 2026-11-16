'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Tag,
  Check,
  ChevronRight,
  ChevronLeft,
  Plane,
  Building2,
  Palmtree,
  Bus,
  Ship,
  Train,
  FileCheck2,
  Briefcase,
  AlertCircle,
  Clock,
  Info,
} from 'lucide-react';
import { useBookingStore, ProductBookingType } from '@/store/bookingStore';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { GATEWAY_FEE_RATES } from '@/services/payments/feeCalculator';

export function Step2Review({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const {
    bookingType,
    item,
    travelers,
    contact,
    promoCode,
    discountAmount,
    applyPromo,
    removePromo,
    convenienceFee,
    insuranceSelected,
    insuranceAmount,
    toggleInsurance,
    paymentMethod,
  } = useBookingStore();

  const { currency, locale } = useTranslation();

  const [inputCoupon, setInputCoupon] = useState(promoCode || '');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponSuccess, setCouponSuccess] = useState(discountAmount > 0);

  // Seat hold countdown timer (15 minutes)
  const [timeLeft, setTimeLeft] = useState(15 * 60);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Compute Base and Taxes based on product
  let baseAmount = 0;
  let taxAmount = 0;

  if (bookingType === 'FLIGHT' && item) {
    baseAmount = (item.basePrice || 3500) * travelers.length;
    taxAmount = (item.taxPrice || 725) * travelers.length;
  } else if (bookingType === 'HOTEL' && item) {
    baseAmount = Math.round((item.totalPrice || 8500) * 0.85);
    taxAmount = Math.round((item.totalPrice || 8500) * 0.15);
  } else if (bookingType === 'PACKAGE' && item) {
    baseAmount = Math.round((item.totalPrice || 15000) * 0.9);
    taxAmount = Math.round((item.totalPrice || 15000) * 0.1);
  } else if ((bookingType === 'BUS' || bookingType === 'LAUNCH') && item) {
    baseAmount = item.totalPrice || item.fareBDT || 2200;
    taxAmount = Math.round(baseAmount * 0.05);
  } else if (bookingType === 'TRAIN' && item) {
    baseAmount = item.totalPrice || (item.fareBDT ? item.fareBDT * (item.seats?.length || 1) : 1850);
    taxAmount = Math.round(baseAmount * 0.05); // Railway 5% service fee/VAT
  } else if (bookingType === 'VISA' && item) {
    baseAmount = item.embassyFee || 5500;
    taxAmount = item.serviceFee || 1500;
  } else {
    baseAmount = item?.totalPrice || 4500;
    taxAmount = Math.round(baseAmount * 0.075);
  }

  const subtotal = baseAmount + taxAmount;
  const currentInsurance = insuranceSelected ? insuranceAmount * travelers.length : 0;
  const feeRule = GATEWAY_FEE_RATES[paymentMethod] || GATEWAY_FEE_RATES.BKASH;
  const calculatedGatewayFee = Math.round((subtotal * feeRule.ratePercent) / 100);
  const finalTotal = Math.max(0, subtotal + calculatedGatewayFee + currentInsurance - discountAmount);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCoupon) return;

    setCouponLoading(true);
    setCouponError('');

    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: inputCoupon,
          amount: subtotal,
          category: bookingType,
        }),
      });

      const data = await res.json();
      if (data.valid) {
        applyPromo(data.code, data.discount);
        setCouponSuccess(true);
        setCouponError('');
      } else {
        setCouponError(data.message || 'Invalid promo code');
        setCouponSuccess(false);
      }
    } catch {
      setCouponError('Network error validating coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    removePromo();
    setInputCoupon('');
    setCouponSuccess(false);
    setCouponError('');
  };

  const getProductIcon = (type: ProductBookingType) => {
    switch (type) {
      case 'FLIGHT':
        return <Plane className="w-5 h-5 text-brand-orange" />;
      case 'HOTEL':
        return <Building2 className="w-5 h-5 text-brand-teal" />;
      case 'PACKAGE':
        return <Palmtree className="w-5 h-5 text-emerald-600" />;
      case 'BUS':
        return <Bus className="w-5 h-5 text-blue-600" />;
      case 'LAUNCH':
        return <Ship className="w-5 h-5 text-cyan-600" />;
      case 'TRAIN':
        return <Train className="w-5 h-5 text-emerald-700" />;
      case 'VISA':
        return <FileCheck2 className="w-5 h-5 text-purple-600" />;
      default:
        return <Briefcase className="w-5 h-5 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Hold Expiration Alert */}
      <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Inventory / Seat Lock is active. Complete checkout to avoid automatic release.
          </span>
        </div>
        <div className="font-mono font-bold text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded-md">
          {formatTimer(timeLeft)}
        </div>
      </div>

      {/* Item Summary Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            {getProductIcon(bookingType)}
            <h3 className="font-bold text-slate-900 text-base">
              Trip Booking Summary ({bookingType})
            </h3>
          </div>

          <span className="text-xs font-bold text-brand-teal bg-teal-50 px-2.5 py-1 rounded-full">
            Confirmed Availability
          </span>
        </div>

        <div className="text-sm space-y-2">
          <p className="font-bold text-brand-navy text-base">
            {item?.title ||
              item?.airlineName ||
              item?.hotel?.name ||
              item?.package?.title ||
              item?.trip?.operator ||
              item?.operator ||
              item?.trainName ||
              item?.name ||
              'Travel Booking'}
          </p>
          <p className="text-xs text-slate-600">
            {item?.flightNumber && `Flight: ${item.flightNumber} (${item.fromCity} to ${item.toCity})`}
            {item?.room && `Room: ${item.room.name} (${item.checkIn} to ${item.checkOut}, ${item.nights} nights)`}
            {item?.trainNumber && `Train: ${item.trainName} (#${item.trainNumber}) &bull; ${item.fromStation} &rarr; ${item.toStation}`}
            {item?.selectedDate && `Departure: ${item.selectedDate}`}
            {(item?.seats || item?.selectedSeats) && ` &bull; Seats: ${(item.seats || item.selectedSeats).join(', ')}`}
            {item?.coachClass && ` &bull; Class: ${item.coachClass}`}
          </p>
          <p className="text-xs text-slate-500">
            Primary Contact: {contact.name || `${travelers[0]?.firstName} ${travelers[0]?.lastName}`} &bull; {contact.email} &bull; {contact.phone}
          </p>
        </div>
      </div>

      {/* Travel Insurance Opt-In Card */}
      <div
        onClick={toggleInsurance}
        className={`p-5 rounded-2xl border cursor-pointer transition-all ${
          insuranceSelected
            ? 'bg-teal-50/70 border-brand-teal shadow-sm'
            : 'bg-white border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={insuranceSelected}
              onChange={() => {}}
              className="mt-1 w-4 h-4 text-brand-teal rounded focus:ring-brand-teal"
            />
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-teal" />
                <h4 className="font-bold text-slate-900 text-sm">
                  Add Comprehensive Travel Insurance Protection
                </h4>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Covers medical emergencies up to BDT 500,000, baggage loss, accidental delays, and trip cancellation reimbursement.
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="font-extrabold text-sm text-brand-navy">
              +{formatPrice(insuranceAmount * travelers.length, currency, locale)}
            </span>
            <span className="block text-[10px] text-slate-400">Total for all</span>
          </div>
        </div>
      </div>

      {/* Promo Code Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Tag className="w-4 h-4 text-brand-orange" />
          <span>Have a Promo Code or Bank Voucher?</span>
        </h3>

        {couponSuccess ? (
          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Coupon {promoCode} applied! Saved {formatPrice(discountAmount, currency, locale)}</span>
            </div>
            <button
              onClick={handleRemoveCoupon}
              className="text-xs text-rose-600 hover:underline font-semibold"
            >
              Remove
            </button>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <input
              type="text"
              value={inputCoupon}
              onChange={(e) => setInputCoupon(e.target.value)}
              placeholder="e.g. BKASH15, HORIZONFLY, NAGADWINTER"
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm uppercase font-mono font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
            <button
              type="submit"
              disabled={couponLoading || !inputCoupon}
              className="px-6 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-40 text-white font-bold text-xs transition-colors"
            >
              {couponLoading ? 'Checking...' : 'Apply Code'}
            </button>
          </form>
        )}

        {couponError && (
          <p className="text-xs text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{couponError}</span>
          </p>
        )}
      </div>

      {/* Transparent Price Breakdown */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">
          Price Breakdown
        </h3>

        <div className="space-y-2 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Base Fare ({travelers.length} Passenger{travelers.length > 1 ? 's' : ''}):</span>
            <span className="font-semibold text-slate-800">{formatPrice(baseAmount, currency, locale)}</span>
          </div>

          <div className="flex justify-between">
            <span>Taxes & Service Surcharges:</span>
            <span className="font-semibold text-slate-800">{formatPrice(taxAmount, currency, locale)}</span>
          </div>

          <div className="flex justify-between">
            <span>Payment Gateway & Convenience ({feeRule.displayName.split('(')[0].trim()} - {feeRule.ratePercent}%):</span>
            <span className="font-semibold text-slate-800">{formatPrice(calculatedGatewayFee, currency, locale)}</span>
          </div>

          {insuranceSelected && (
            <div className="flex justify-between text-brand-teal font-semibold">
              <span>Travel Insurance:</span>
              <span>+{formatPrice(currentInsurance, currency, locale)}</span>
            </div>
          )}

          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>Promo Code Discount ({promoCode}):</span>
              <span>-{formatPrice(discountAmount, currency, locale)}</span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 text-base font-extrabold text-brand-navy">
            <span>Total Payable:</span>
            <span className="text-2xl text-brand-orange">
              {formatPrice(finalTotal, currency, locale)}
            </span>
          </div>
        </div>
      </div>

      {/* Official Sourced Cancellation Policy Card */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
        <div className="flex items-center gap-1.5 font-bold text-slate-800">
          <Info className="w-4 h-4 text-slate-500" />
          <span>Sourced Cancellation & Refund Policy</span>
        </div>
        <p className="leading-relaxed text-[11px] text-slate-500">
          {bookingType === 'TRAIN'
            ? 'Bangladesh Railway policy: 48+ hrs prior: 10% deduction; 24-48 hrs: 25% deduction; 12-24 hrs: 50% deduction; Under 12 hrs: non-refundable. Service and gateway fees are non-refundable.'
            : bookingType === 'BUS' || bookingType === 'LAUNCH'
            ? 'Operator policy: 24+ hrs prior: 10% cancellation charge; 12-24 hrs: 25% charge; Under 12 hrs or after departure: non-refundable.'
            : 'Standard ticket terms: Cancellable according to supplier fare rules. Refunds processed back to original payment method within 5-7 banking days.'}
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 min-h-[44px]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Edit Passenger Details</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all active:scale-95 min-h-[44px]"
        >
          <span>Proceed to Payment</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default Step2Review;
