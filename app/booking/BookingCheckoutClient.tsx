'use client';

import React, { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Check } from 'lucide-react';
import { useBookingStore } from '@/store/bookingStore';
import Step1Travelers from '@/components/booking/Step1Travelers';

// Dynamically import subsequent steps to keep initial checkout bundle under 170 KB
const Step2Review = dynamic(() => import('@/components/booking/Step2Review'), {
  loading: () => (
    <div className="bg-white rounded-2xl p-8 border border-slate-200 animate-pulse space-y-4">
      <div className="h-6 bg-slate-200 rounded w-1/3" />
      <div className="h-24 bg-slate-100 rounded-xl" />
      <div className="h-12 bg-slate-200 rounded-xl" />
    </div>
  ),
});

const Step3Payment = dynamic(() => import('@/components/booking/Step3Payment'), {
  loading: () => (
    <div className="bg-white rounded-2xl p-8 border border-slate-200 animate-pulse space-y-4">
      <div className="h-6 bg-slate-200 rounded w-1/3" />
      <div className="grid grid-cols-3 gap-3">
        <div className="h-16 bg-slate-100 rounded-xl" />
        <div className="h-16 bg-slate-100 rounded-xl" />
        <div className="h-16 bg-slate-100 rounded-xl" />
      </div>
      <div className="h-12 bg-slate-200 rounded-xl" />
    </div>
  ),
});

const Step4Confirmation = dynamic(() => import('@/components/booking/Step4Confirmation'), {
  loading: () => (
    <div className="bg-white rounded-2xl p-8 border border-slate-200 animate-pulse space-y-4">
      <div className="h-8 bg-emerald-100 rounded w-1/2 mx-auto" />
      <div className="h-32 bg-slate-100 rounded-xl" />
    </div>
  ),
});

export function BookingCheckoutClient() {
  const searchParams = useSearchParams();
  const {
    step,
    setStep,
    item,
    setBookingItem,
    setSelectedSeats,
    confirmedBooking,
    setConfirmedBooking,
  } = useBookingStore();

  useEffect(() => {
    const intentToken = searchParams.get('intent');
    // Always load explicit ?intent= from AI Planner / deep-link even if a previous item is in store
    if (!intentToken && item) return;

    const url = intentToken
      ? `/api/booking/intent?token=${encodeURIComponent(intentToken)}`
      : '/api/booking/intent';

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.intent) {
          const pType = data.intent.productType;
          const payload = {
            ...(data.intent.itemPayload || {}),
            title: data.intent.itemPayload?.title || data.intent.productTitle,
            totalPrice:
              data.intent.itemPayload?.totalPrice ||
              data.intent.itemPayload?.priceBDT ||
              data.intent.itemPayload?.fareBDT ||
              data.intent.priceShownBDT,
          };
          setBookingItem(pType, payload);
          setStep(1);
          if (payload.seats || payload.selectedSeats) {
            setSelectedSeats(payload.seats || payload.selectedSeats);
          }
        }
      })
      .catch(() => {});
  }, [searchParams, setBookingItem, setSelectedSeats, setStep]);

  const steps = [
    { number: 1, title: 'Travelers', desc: 'Passenger Details' },
    { number: 2, title: 'Review', desc: 'Add-ons & Promo' },
    { number: 3, title: 'Payment', desc: 'bKash / Cards' },
    { number: 4, title: 'Confirmation', desc: 'E-Ticket & PNR' },
  ];

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Checkout Stepper Bar */}
      <div className="bg-white border-b border-slate-200 py-6 px-4 sm:px-6 lg:px-8 shadow-sm">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            {steps.map((s, idx) => {
              const isCompleted = step > s.number;
              const isCurrent = step === s.number;

              return (
                <React.Fragment key={s.number}>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div
                      className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-brand-orange text-white shadow-md ring-4 ring-orange-100'
                          : 'bg-slate-100 text-slate-400 border border-slate-200'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : s.number}
                    </div>

                    <div className="hidden sm:block text-left">
                      <span className={`block text-xs font-bold ${isCurrent ? 'text-brand-navy' : 'text-slate-500'}`}>
                        {s.title}
                      </span>
                      <span className="block text-[10px] text-slate-400">{s.desc}</span>
                    </div>
                  </div>

                  {idx < steps.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 sm:mx-4 transition-all ${
                        step > s.number ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Current Step Label on Mobile Devices */}
          <div className="sm:hidden text-center mt-3 pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-brand-navy">
              Step {step} of 4: {steps[step - 1]?.title} &bull; <span className="text-slate-500 font-normal">{steps[step - 1]?.desc}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Form Step Area */}
      <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-8">
        {step === 1 && <Step1Travelers onNext={() => setStep(2)} />}
        {step === 2 && <Step2Review onBack={() => setStep(1)} onNext={() => setStep(3)} />}
        {step === 3 && (
          <Step3Payment
            onBack={() => setStep(2)}
            onSuccess={(booking) => {
              setConfirmedBooking(booking);
              setStep(4);
            }}
          />
        )}
        {step === 4 && <Step4Confirmation booking={confirmedBooking} />}
      </div>
    </div>
  );
}

export default BookingCheckoutClient;
