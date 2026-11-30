'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  Calendar,
  Printer,
  ShieldCheck,
  Home,
  MessageCircle,
  Receipt,
  Clock,
  ExternalLink,
  QrCode,
  Download,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { APP_CONFIG } from '@/lib/constants';
import { ETicketModal, extractETicketInfo } from '@/components/booking/ETicketModal';

export function Step4Confirmation({ booking }: { booking: any }) {
  const { currency, locale } = useTranslation();
  const [isThermal, setIsThermal] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const ticketInfo = extractETicketInfo(booking);

  // Trigger celebration confetti on mount dynamically without bloating initial bundle
  useEffect(() => {
    import('canvas-confetti')
      .then((module) => {
        const confetti = module.default;
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      })
      .catch(() => {});
  }, []);

  const bookingRef = booking?.bookingReference || 'PENDING';
  const bookingType = booking?.bookingType || 'FLIGHT';
  const totalAmount =
    booking?.totalAmountPaisa && booking.totalAmountPaisa > 0
      ? Math.round(booking.totalAmountPaisa / 100)
      : (booking?.totalAmount ?? 0);
  const guestName = booking?.guestName || 'Valued Traveler';
  const guestEmail = booking?.guestEmail || '';
  const isPendingIssuance = booking?.ticketingStatus === 'PENDING_OFFICIAL_ISSUANCE';
  const isOffice = booking?.payments?.[0]?.gatewayName === 'OFFICE' || booking?.status === 'PENDING';

  const issuedDocument = booking?.issuedDocument;
  const verificationCode = issuedDocument?.verificationCode || `HV-${bookingRef.slice(-6)}`;
  const issuerStatement = issuedDocument?.issuerStatement || 'Official travel document issued by Horizon Voyages partner network.';
  const docType = issuedDocument?.documentType || (bookingType === 'HOTEL' ? 'VOUCHER' : bookingType === 'TRAIN' && isPendingIssuance ? 'BOOKING RECEIPT' : 'E-TICKET');

  const handlePrintA4 = () => {
    setIsThermal(false);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const handlePrintThermal = () => {
    setIsThermal(true);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const generateIcsCalendar = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Horizon Voyages//Travel Reservation//EN',
      'BEGIN:VEVENT',
      `SUMMARY:Horizon Voyages Booking (${bookingRef})`,
      `DESCRIPTION:Travel reservation with Horizon Voyages. PNR: ${bookingRef}. Thank you for booking!`,
      `LOCATION:${APP_CONFIG.brandName} Bangladesh`,
      'DTSTART:20261120T090000Z',
      'DTEND:20261120T120000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `${bookingRef}-itinerary.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const whatsappShareUrl = `https://wa.me/8801675360022?text=${encodeURIComponent(
    `Hello Horizon Voyages, I have completed booking ${bookingRef} (${bookingType}). Total: BDT ${totalAmount.toLocaleString()}. Please share itinerary update.`
  )}`;

  return (
    <div className={`space-y-6 ${isThermal ? 'thermal-mode' : ''}`}>
      {/* Success Notification Alert */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3 no-print">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          {isPendingIssuance ? <Clock className="w-10 h-10 text-amber-600" /> : <CheckCircle className="w-10 h-10" />}
        </div>
        <span className={`inline-block px-3 py-1 rounded-full text-white font-extrabold text-xs uppercase tracking-wider ${isPendingIssuance ? 'bg-amber-600' : 'bg-emerald-600'}`}>
          {isPendingIssuance ? 'Concierge Request Placed & Pending Issuance' : isOffice ? 'Offline Office Reservation Placed' : 'Booking Confirmed & Guaranteed'}
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
          Thank you, {guestName}!
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
          {isPendingIssuance
            ? 'Your booking receipt has been generated. Our authorized ticketing agent is issuing your Bangladesh Railway e-ticket.'
            : `Your reservation has been confirmed. A formal ${docType} copy and tax invoice has been sent to `}
          <strong className="text-brand-navy">{guestEmail}</strong>.
        </p>

        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-emerald-300 shadow-sm font-mono text-sm">
          <span className="text-slate-400">PNR / Booking Reference:</span>
          <strong className="text-brand-navy text-lg">{bookingRef}</strong>
        </div>
      </div>

      {/* Action Buttons Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 no-print">
        <button
          type="button"
          onClick={() => setTicketModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download E-Ticket</span>
        </button>

        <button
          onClick={handlePrintA4}
          className="px-5 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>Print A4 Ticket</span>
        </button>

        <button
          onClick={handlePrintThermal}
          className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-2 transition-colors"
        >
          <Receipt className="w-4 h-4 text-slate-600" />
          <span>80mm Thermal Mode</span>
        </button>

        <button
          onClick={generateIcsCalendar}
          className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-2 transition-colors"
        >
          <Calendar className="w-4 h-4 text-brand-orange" />
          <span>Add to Calendar</span>
        </button>

        <a
          href={whatsappShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition-colors shadow-sm"
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp Concierge</span>
        </a>

        <Link
          href={`/verify/${verificationCode}`}
          target="_blank"
          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          <span>Verify Online</span>
        </Link>
      </div>

      {/* Printable Digital Document Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden print:border-none print:shadow-none relative">
        {/* Watermark Overlay */}
        {isPendingIssuance && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10">
            <div className="transform -rotate-25 border-4 border-dashed border-rose-500/25 px-8 py-3 rounded-2xl text-2xl sm:text-4xl font-black text-rose-500/20 uppercase tracking-widest text-center">
              PENDING OFFICIAL ISSUANCE
            </div>
          </div>
        )}

        {/* Ticket Header */}
        <div className="bg-brand-navy text-white p-6 sm:p-8 flex items-center justify-between border-b-4 border-brand-orange">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl sm:text-2xl tracking-tight">HORIZON</span>
              <span className="font-bold text-xl sm:text-2xl text-brand-orange">VOYAGES</span>
            </div>
            <p className="text-xs text-slate-300 mt-1">Official Electronic Travel Document &bull; {docType}</p>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-300 block uppercase">Booking Reference</span>
            <span className="text-xl sm:text-2xl font-mono font-extrabold text-brand-orange">
              {bookingRef}
            </span>
          </div>
        </div>

        {/* Ticket Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-slate-100 pb-6">
            <div>
              <span className="text-slate-400 block uppercase text-[10px]">Passenger / Guest</span>
              <strong className="text-slate-900 text-sm">{guestName}</strong>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px]">Category</span>
              <strong className="text-slate-900 text-sm">{bookingType}</strong>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px]">Verification Code</span>
              <strong className="text-brand-navy text-sm font-mono">{verificationCode}</strong>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px]">Total Paid (BDT)</span>
              <strong className="text-brand-orange text-sm font-extrabold">
                {formatPrice(totalAmount, currency, locale)}
              </strong>
            </div>
          </div>

          {/* Full Itinerary Details */}
          {ticketInfo.detailRows.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-b border-slate-100 pb-6 text-xs">
              <div className="col-span-2 sm:col-span-3">
                <strong className="text-brand-navy text-sm">{ticketInfo.mainTitle}</strong>
                {ticketInfo.subtitle && (
                  <p className="text-xs text-slate-500">{ticketInfo.subtitle}</p>
                )}
              </div>
              {ticketInfo.detailRows.map((row) => (
                <div key={row.label} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">{row.label}</span>
                  <strong className="text-slate-800">{row.value}</strong>
                </div>
              ))}
            </div>
          )}

          {/* Issuer Statement Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <p className="font-bold text-slate-900">Issuer Statement & Validity</p>
            <p className="text-[11px] text-slate-600 leading-relaxed italic">
              {issuerStatement}
            </p>
          </div>

          {/* Security & Regulatory Notes */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-600">
            <div>
              <p className="font-bold text-slate-800">Govt. Travel Tax & VAT Compliant</p>
              <p className="text-[11px] text-slate-500">
                Civil Aviation License: {APP_CONFIG.civilAviationLicense} &bull; 24/7 Helpline: +880 1675-360022
              </p>
            </div>
            <div className="flex items-center gap-2">
              <QrCode className="w-6 h-6 text-slate-700" />
              <span className="text-[10px] font-mono text-slate-500">
                verify/{verificationCode}
              </span>
            </div>
          </div>
        </div>

        {/* Ticket Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
          Present this official travel voucher along with valid photo NID or Passport at check-in counter.
        </div>
      </div>

      {/* Return Navigation */}
      <div className="flex justify-center pt-6 no-print">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
        >
          <Home className="w-4 h-4" />
          <span>Return to Homepage</span>
        </Link>
      </div>

      <ETicketModal
        isOpen={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        booking={booking}
      />
    </div>
  );
}

export default Step4Confirmation;
