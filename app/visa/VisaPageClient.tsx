'use client';

import React, { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FileCheck,
  Clock,
  CheckCircle2,
  Send,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Check,
  CreditCard,
  Lock,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useTranslation } from '@/lib/translations';
import { useBookingStore } from '@/store/bookingStore';

export function VisaPageClient({ visaServices }: { visaServices: any[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currency, locale } = useTranslation();
  const { setBookingItem, setContact, setTravelers } = useBookingStore();
  const formRef = useRef<HTMLFormElement>(null);

  const countryQuery = searchParams.get('country') || '';

  const [selectedCountry, setSelectedCountry] = useState<string>(
    countryQuery || visaServices[0]?.country || 'Thailand'
  );

  // Form state
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [travelDate, setTravelDate] = useState('2026-12-15');
  const [applicantCount, setApplicantCount] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const currentService =
    visaServices.find(
      (v) =>
        v.country.toLowerCase() === selectedCountry.toLowerCase() ||
        v.country.toLowerCase().includes(selectedCountry.toLowerCase())
    ) || visaServices[0];

  const requirementsList: string[] = currentService
    ? JSON.parse(currentService.requirements || '[]')
    : [];
  const documentsList: string[] = currentService
    ? JSON.parse(currentService.documentsList || '[]')
    : [];

  const validateApplicantFields = (): string | null => {
    const cleanName = applicantName.trim();
    const cleanEmail = applicantEmail.trim();
    const cleanPhone = applicantPhone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      return 'Please enter Applicant Full Name before proceeding.';
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return 'Please enter a valid Email Address before proceeding.';
    }
    if (phoneDigits.length < 10) {
      return 'Please enter a valid Phone / WhatsApp Number (at least 10 digits) before proceeding.';
    }
    if (!travelDate) {
      return 'Please select your Intended Travel Date before proceeding.';
    }
    return null;
  };

  const handleBookAndPayOnline = () => {
    setSubmitError('');

    // Trigger native HTML5 validity check + custom field validation
    if (formRef.current && !formRef.current.reportValidity()) {
      setSubmitError('Please fill in all required applicant information (Name, Email, and Phone) before proceeding to payment.');
      return;
    }

    const validationError = validateApplicantFields();
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    const cleanName = applicantName.trim();
    const cleanEmail = applicantEmail.trim();
    const cleanPhone = applicantPhone.trim();
    const count = parseInt(applicantCount, 10) || 1;
    const feePerPerson = currentService?.feeBDT || 4500;
    const totalPrice = feePerPerson * count;

    const nameParts = cleanName.split(/\s+/);
    const firstName = nameParts[0] || cleanName;
    const lastName = nameParts.slice(1).join(' ') || firstName;

    setContact({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
    });

    setTravelers(
      Array.from({ length: count }, (_, idx) => ({
        title: 'MR' as const,
        firstName: idx === 0 ? firstName : '',
        lastName: idx === 0 ? lastName : '',
        dateOfBirth: '1995-01-01',
        gender: 'MALE' as const,
        nationality: 'Bangladeshi',
        email: idx === 0 ? cleanEmail : undefined,
        phone: idx === 0 ? cleanPhone : undefined,
      }))
    );

    setBookingItem('VISA', {
      country: currentService.country,
      countryBn: currentService.countryBn,
      flag: currentService.flag,
      visaType: currentService.visaType,
      processingDays: currentService.processingDays,
      feeBDT: feePerPerson,
      applicantCount: count,
      travelDate,
      applicantName: cleanName,
      applicantEmail: cleanEmail,
      applicantPhone: cleanPhone,
      totalPrice,
    });

    router.push('/booking');
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: applicantName,
          email: applicantEmail,
          phone: applicantPhone,
          destination: currentService.country,
          travelDate,
          guests: applicantCount,
          type: 'VISA',
          details: `Visa Consultation requested for ${currentService.country} (${currentService.visaType}). Applicants: ${applicantCount}`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSubmitSuccess(true);
        setApplicantName('');
        setApplicantEmail('');
        setApplicantPhone('');
      } else {
        setSubmitError(data.message || 'Failed to submit application enquiry');
      }
    } catch (err: any) {
      setSubmitError('Network error submitting visa application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      <div className="bg-brand-navy text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-400/20 text-brand-teal text-xs font-bold uppercase tracking-wider mb-2">
            <FileCheck className="w-3.5 h-3.5" />
            <span>99.2% Visa Approval Rate</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            Professional Visa Assistance & eVisa Processing
          </h1>
          <p className="text-slate-300 text-sm mt-2 max-w-xl">
            Certified document verification, embassy appointment scheduling, and fast-track processing for Bangladeshi passport holders.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Country Selector Pills */}
        <div className="flex flex-wrap gap-2 mb-8 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto no-scrollbar">
          {visaServices.map((v) => (
            <button
              key={v.id}
              onClick={() => {
                setSelectedCountry(v.country);
                setSubmitSuccess(false);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                selectedCountry.toLowerCase() === v.country.toLowerCase()
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-brand-navy'
              }`}
            >
              {v.country}
            </button>
          ))}
        </div>

        {/* 2-Column: Checklist vs Application Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Requirements & Fees */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold text-brand-teal uppercase tracking-wider block">
                    {currentService.countryCode} &bull; {currentService.visaType}
                  </span>
                  <h2 className="text-2xl font-extrabold text-brand-navy mt-0.5">
                    {currentService.country} Visa Requirements
                  </h2>
                </div>

                <div className="bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 flex items-center gap-2 text-xs text-slate-700 font-semibold">
                  <Clock className="w-4 h-4 text-brand-orange" />
                  <span>Processing: {currentService.processingTime}</span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {currentService.description}
              </p>

              {/* Fee Breakdown */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2 text-xs">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                  Government & Processing Fee Breakdown
                </h3>
                <div className="flex justify-between text-slate-700">
                  <span>Embassy / Government Visa Fee:</span>
                  <strong className="text-slate-900 font-mono">
                    {formatPrice(currentService.feeBDT, currency, locale)}
                  </strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Horizon Verification & Service Charge:</span>
                  <strong className="text-slate-900 font-mono">
                    {formatPrice(currentService.serviceChargeBDT, currency, locale)}
                  </strong>
                </div>
                <div className="flex justify-between pt-2 border-t border-amber-200 text-sm font-extrabold text-brand-navy">
                  <span>Total All-Inclusive Fee:</span>
                  <span className="text-brand-orange">
                    {formatPrice(currentService.feeBDT + currentService.serviceChargeBDT, currency, locale)}
                  </span>
                </div>
              </div>

              {/* Requirements Checklist */}
              <div className="space-y-3">
                <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider">
                  Mandatory Document Checklist
                </h3>
                <div className="space-y-2">
                  {requirementsList.map((req, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Instant Application Form */}
          <div className="lg:col-span-5 sticky top-24">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float space-y-5">
              <div>
                <span className="text-xs font-bold text-brand-orange uppercase tracking-wider block">
                  Express Submission
                </span>
                <h3 className="text-lg font-extrabold text-brand-navy mt-0.5">
                  Apply for {currentService.country} Visa
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Submit your details. Our visa specialist will audit your documents today.
                </p>
              </div>

              {submitSuccess ? (
                <div className="py-8 text-center space-y-3 bg-emerald-50 rounded-2xl p-6 border border-emerald-200 animate-in zoom-in-95">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6 stroke-[3]" />
                  </div>
                  <h4 className="font-extrabold text-slate-900 text-base">Application Received!</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Our Dhaka visa consultant has received your file for <strong>{currentService.country}</strong> and will contact you via WhatsApp / phone within 2 hours.
                  </p>
                  <button
                    onClick={() => setSubmitSuccess(false)}
                    className="px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-bold"
                  >
                    Submit Another Application
                  </button>
                </div>
              ) : (
                <form ref={formRef} onSubmit={handleEnquirySubmit} className="space-y-4">
                  {submitError && (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Applicant Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={applicantName}
                      onChange={(e) => {
                        setApplicantName(e.target.value);
                        if (submitError) setSubmitError('');
                      }}
                      placeholder="e.g. Tanvir Ahmed"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={applicantEmail}
                      onChange={(e) => {
                        setApplicantEmail(e.target.value);
                        if (submitError) setSubmitError('');
                      }}
                      placeholder="e.g. name@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number (WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={applicantPhone}
                      onChange={(e) => {
                        setApplicantPhone(e.target.value);
                        if (submitError) setSubmitError('');
                      }}
                      placeholder="+8801819123456"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Intended Date
                      </label>
                      <input
                        type="date"
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        No. of Applicants
                      </label>
                      <select
                        value={applicantCount}
                        onChange={(e) => setApplicantCount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                      >
                        <option value="1">1 Person</option>
                        <option value="2">2 Persons</option>
                        <option value="3">3 Persons</option>
                        <option value="4">4+ (Family)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleBookAndPayOnline}
                      className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-emerald-200" />
                      <span>
                        Book & Pay Online (
                        {formatPrice(
                          (currentService?.feeBDT || 4500) * (parseInt(applicantCount, 10) || 1),
                          currency,
                          locale
                        )}
                        ) &rarr;
                      </span>
                    </button>

                    <div className="relative py-1">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-200" />
                      </div>
                      <div className="relative flex justify-center text-[10px] uppercase">
                        <span className="bg-white px-2 text-slate-400 font-bold">Or Request Audit First</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-brand-orange" />
                      <span>{submitting ? 'Submitting File...' : 'Request Free File Audit'}</span>
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5 pt-1">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Pay with bKash, Nagad, Rocket, Upay, Cards, or Office Cash</span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VisaPageClient;
