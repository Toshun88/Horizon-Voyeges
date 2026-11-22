'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  MapPin,
  Star,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Send,
  MessageCircle,
  HelpCircle,
  Calendar,
  Users,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { useBookingStore } from '@/store/bookingStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';
import CompactPlannerWidget from '@/components/ai-planner/CompactPlannerWidget';

interface ItineraryItem {
  day: number;
  title: string;
  description: string;
}

export function HolidayDetailClient({ pkg }: { pkg: any }) {
  const router = useRouter();
  const { t, currency, locale } = useTranslation();
  const { setBookingItem } = useBookingStore();

  const { isAuthenticated } = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [activeImage, setActiveImage] = useState(pkg.mainImage);
  const [expandedDay, setExpandedDay] = useState<number>(1);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);

  // Form states
  const [travelersCount, setTravelersCount] = useState(2);
  const [selectedDate, setSelectedDate] = useState('2026-11-25');
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryEmail, setEnquiryEmail] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');

  const itinerary: ItineraryItem[] = JSON.parse(pkg.itinerary || '[]');
  const inclusions: string[] = JSON.parse(pkg.inclusions || '[]');
  const exclusions: string[] = JSON.parse(pkg.exclusions || '[]');
  const images: string[] = JSON.parse(pkg.images || '[]');

  const totalPrice = pkg.pricePerPerson * travelersCount;

  const handleInstantBook = async () => {
    if (!isAuthenticated) {
      try {
        await fetch('/api/booking/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productType: 'PACKAGE',
            productTitle: pkg.title,
            itemId: pkg.id,
            itemPayload: {
              package: pkg,
              travelersCount,
              selectedDate,
              totalPrice,
            },
            priceShownBDT: totalPrice,
            passengersCount: travelersCount,
            returnUrl: '/booking',
          }),
        });
      } catch (e) {
        console.error('Failed to create package intent:', e);
      }
      setAuthModalOpen(true);
      return;
    }

    setBookingItem('PACKAGE', {
      package: pkg,
      travelersCount,
      selectedDate,
      totalPrice,
    });
    router.push('/booking');
  };

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnquirySubmitted(true);
    setTimeout(() => {
      setEnquiryModalOpen(false);
      setEnquirySubmitted(false);
    }, 3000);
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Top Banner */}
      <div className="bg-white border-b border-slate-200 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-brand-navy text-white text-[11px] font-bold">
                {pkg.durationDays} Days / {pkg.durationNights} Nights
              </span>
              <span className="text-xs font-semibold text-brand-teal">
                {pkg.destination}, {pkg.country}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {pkg.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setEnquiryModalOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:border-brand-navy bg-white text-xs font-bold text-slate-800 transition-colors"
            >
              Custom Enquiry
            </button>
            <button
              onClick={handleInstantBook}
              className="px-6 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-md active:scale-95"
            >
              Book Package Now
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Main Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl overflow-hidden mb-8 shadow-card">
          <div className="md:col-span-3 h-80 sm:h-96 md:h-[420px] bg-slate-100 overflow-hidden relative">
            <img src={activeImage} alt={pkg.title} className="w-full h-full object-cover" />
          </div>
          <div className="grid grid-cols-3 md:grid-cols-1 gap-2">
            {[pkg.mainImage, ...images].slice(0, 4).map((img, i) => (
              <div
                key={i}
                onClick={() => setActiveImage(img)}
                className={`cursor-pointer h-24 md:h-[98px] rounded-xl overflow-hidden border-2 transition-all ${
                  activeImage === img ? 'border-brand-orange shadow-md' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`${pkg.title} ${i}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>

        {/* Content & Booking Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Info */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
              <h2 className="text-lg font-bold text-brand-navy">Tour Overview</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pkg.description}
              </p>
            </div>

            {/* Day-by-Day Accordion Itinerary */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <h2 className="text-xl font-extrabold text-brand-navy">
                Day-by-Day Itinerary ({itinerary.length} Days)
              </h2>

              <div className="space-y-3">
                {itinerary.map((item) => {
                  const isOpen = expandedDay === item.day;
                  return (
                    <div
                      key={item.day}
                      className="border border-slate-200 rounded-xl overflow-hidden transition-all"
                    >
                      <button
                        onClick={() => setExpandedDay(isOpen ? 0 : item.day)}
                        className={`w-full p-4 text-left flex items-center justify-between transition-colors ${
                          isOpen ? 'bg-brand-navy text-white' : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                              isOpen ? 'bg-brand-orange text-white' : 'bg-brand-navy text-white'
                            }`}
                          >
                            {item.day}
                          </span>
                          <span className="font-bold text-sm sm:text-base">
                            Day {item.day}: {item.title}
                          </span>
                        </div>
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isOpen && (
                        <div className="p-4 bg-white text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                          {item.description}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inclusions vs Exclusions */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <h2 className="text-lg font-bold text-brand-navy">Package Inclusions & Exclusions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Inclusions */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>What is Included</span>
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {inclusions.map((inc, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Exclusions */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1.5">
                    <X className="w-4 h-4 text-rose-500" />
                    <span>What is Not Included</span>
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {exclusions.map((exc, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* AI Customization Callout */}
            <CompactPlannerWidget
              destinationName={pkg.destination || pkg.title}
              defaultDurationDays={pkg.durationDays || 3}
            />
          </div>

          {/* Sticky Booking Widget */}
          <div className="lg:col-span-4 sticky top-24 space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-float space-y-5">
              <div>
                <span className="text-xs uppercase text-slate-400 font-bold block">Starting From</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-3xl font-extrabold text-brand-navy">
                    {formatPrice(pkg.pricePerPerson, currency, locale)}
                  </span>
                  <span className="text-xs text-slate-500">/ person</span>
                </div>
              </div>

              {/* Number of Travelers */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Number of Persons
                </label>
                <div className="flex items-center gap-3">
                  {[1, 2, 4, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTravelersCount(num)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        travelersCount === num
                          ? 'bg-brand-navy text-white border-brand-navy'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {num} {num === 1 ? 'Adult' : 'Adults'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Departure Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Departure Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              {/* Total Calculation */}
              <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Price ({travelersCount} Person):</span>
                  <span>{formatPrice(totalPrice, currency, locale)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-brand-navy text-base pt-2 border-t border-slate-100">
                  <span>Total Amount:</span>
                  <span className="text-xl text-brand-orange">
                    {formatPrice(totalPrice, currency, locale)}
                  </span>
                </div>
              </div>

              <button
                onClick={handleInstantBook}
                className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-bold text-sm shadow-lg shadow-amber-500/25 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <span>Book This Package</span>
              </button>

              <button
                onClick={() => setEnquiryModalOpen(true)}
                className="w-full py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors"
              >
                Send Custom Tour Enquiry
              </button>

              <div className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5 pt-1">
                <ShieldCheck className="w-4 h-4 text-brand-teal" />
                <span>Authorized Agency &bull; Instant Confirmation</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enquiry Modal */}
      {enquiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setEnquiryModalOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 z-10 border border-slate-200 animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-brand-navy mb-1">Request Custom Quotation</h3>
            <p className="text-xs text-slate-500 mb-4">{pkg.title}</p>

            {enquirySubmitted ? (
              <div className="py-8 text-center space-y-2">
                <Check className="w-12 h-12 text-emerald-500 mx-auto" />
                <h4 className="font-bold text-slate-900">Enquiry Received!</h4>
                <p className="text-xs text-slate-600">
                  Our holiday specialist will call you shortly with your custom package itinerary.
                </p>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Your Full Name</label>
                  <input
                    type="text"
                    required
                    value={enquiryName}
                    onChange={(e) => setEnquiryName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={enquiryEmail}
                    onChange={(e) => setEnquiryEmail(e.target.value)}
                    placeholder="e.g. tanvir@gmail.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={enquiryPhone}
                    onChange={(e) => setEnquiryPhone(e.target.value)}
                    placeholder="+8801XXXXXXXXX"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full mt-2 py-3 rounded-xl bg-brand-orange text-white font-bold text-xs"
                >
                  Submit Tour Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Checkout Authentication Modal */}
      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          setAuthModalOpen(false);
          setBookingItem('PACKAGE', {
            package: pkg,
            travelersCount,
            selectedDate,
            totalPrice,
          });
          router.push('/booking');
        }}
      />
    </div>
  );
}

export default HolidayDetailClient;
