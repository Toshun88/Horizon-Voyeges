'use client';

import React from 'react';
import {
  X,
  Download,
  Printer,
  Plane,
  Building2,
  Bus,
  Ship,
  Train,
  FileCheck2,
  Palmtree,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  User,
  CreditCard,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { APP_CONFIG } from '@/lib/constants';
import { useTranslation } from '@/lib/translations';

interface ParsedETicketInfo {
  pnr: string;
  bookingType: string;
  docTitle: string;
  statusLabel: string;
  isPendingIssuance: boolean;
  ticketNumber: string;
  verificationCode: string;
  issuedAt: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  totalAmount: number;
  taxAmount: number;
  convenienceFee: number;
  discountAmount: number;
  currency: string;
  paymentMethod: string;
  transactionId: string;
  mainTitle: string;
  subtitle: string;
  routeLine: string;
  detailRows: Array<{ label: string; value: string }>;
  seatsOrRooms: string[];
  passengers: Array<{ name: string; idMasked?: string; seat?: string }>;
  issuerStatement: string;
}

function safeParseJson(raw?: string | null): any {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function getCategoryLabel(bookingType: string, isPendingIssuance: boolean): string {
  switch (bookingType) {
    case 'FLIGHT':
      return 'Electronic Air Ticket (E-Ticket)';
    case 'HOTEL':
      return 'Confirmed Hotel Accommodation Voucher';
    case 'BUS':
      return 'Official Bus E-Ticket';
    case 'LAUNCH':
      return 'River Launch Boarding Pass & E-Ticket';
    case 'TRAIN':
      return isPendingIssuance
        ? 'Bangladesh Railway E-Ticket & Concierge Receipt'
        : 'Bangladesh Railway E-Ticket';
    case 'VISA':
      return 'Official Visa Processing E-Receipt';
    case 'PACKAGE':
    case 'AI_PLAN':
      return 'Confirmed Tour Package E-Voucher';
    default:
      return 'Official Travel E-Ticket';
  }
}

export function extractETicketInfo(booking: any): ParsedETicketInfo {
  const firstItemRecord = booking?.items?.[0] || {};
  const parsedDetails = safeParseJson(firstItemRecord.detailsJson);
  const item = parsedDetails.item || booking?.item || {};
  const storedTravelers = Array.isArray(parsedDetails.travelers) ? parsedDetails.travelers : [];
  const dbPassengers = Array.isArray(booking?.passengers) ? booking.passengers : [];
  const ticketRecord = booking?.tickets?.[0] || booking?.issuedDocument || {};
  const ticketDoc = ticketRecord?.documents?.[0] || {};
  const paymentRecord = booking?.payments?.[0] || {};

  const bookingType = String(booking?.bookingType || 'TRAVEL').toUpperCase();
  const pnr = booking?.bookingReference || 'HV-CONFIRMED';
  const isPendingIssuance = booking?.ticketingStatus === 'PENDING_OFFICIAL_ISSUANCE';

  const totalAmount =
    booking?.totalAmountPaisa && booking.totalAmountPaisa > 0
      ? Math.round(booking.totalAmountPaisa / 100)
      : Number(booking?.totalAmount ?? item?.totalPrice ?? 0);

  const taxAmount = Number(booking?.taxAmount ?? 0);
  const convenienceFee = Number(booking?.convenienceFee ?? 0);
  const discountAmount = Number(booking?.discountAmount ?? 0);

  const seatsList: string[] = Array.isArray(item?.seats)
    ? item.seats
    : Array.isArray(item?.selectedSeats)
    ? item.selectedSeats
    : [];

  const passengersSource = dbPassengers.length > 0 ? dbPassengers : storedTravelers;
  const passengers =
    passengersSource.length > 0
      ? passengersSource.map((p: any, idx: number) => ({
          name:
            `${p.title ? p.title + ' ' : ''}${p.firstName || p.name || ''} ${p.lastName || ''}`.trim() ||
            booking?.guestName ||
            `Passenger #${idx + 1}`,
          idMasked: p.idNumberMasked || p.nidNumber || p.passportNumber || undefined,
          seat: p.seatNumber || seatsList[idx] || undefined,
        }))
      : [
          {
            name: booking?.guestName || 'Valued Traveler',
            seat: seatsList.join(', ') || undefined,
          },
        ];

  const detailRows: Array<{ label: string; value: string }> = [];
  let mainTitle = firstItemRecord.title || `${bookingType} Reservation`;
  let subtitle = firstItemRecord.description || '';
  let routeLine = '';

  if (bookingType === 'FLIGHT') {
    const from = item.fromCity || item.origin || item.from || 'DAC';
    const to = item.toCity || item.destination || item.to || 'CXB';
    const tripMode = item.tripType || 'oneWay';
    mainTitle = item.airlineName || mainTitle;
    if (tripMode === 'multiCity' && Array.isArray(item.legsSummary) && item.legsSummary.length > 0) {
      routeLine = item.legsSummary.map((l: any) => `${l.fromAirportCode} → ${l.toAirportCode}`).join(' | ');
      subtitle = `Multi-City Flight Itinerary (${item.legsSummary.length} Flights)`;
      detailRows.push({ label: 'Trip Type', value: `Multi-City (${item.legsSummary.length} Segments)` });
      item.legsSummary.forEach((leg: any, idx: number) => {
        detailRows.push({
          label: `Flight ${idx + 1} (${leg.departureDate || ''})`,
          value: `${leg.fromCity} (${leg.fromAirportCode}) → ${leg.toCity} (${leg.toAirportCode}) • ${leg.depTime}–${leg.arrTime}`,
        });
      });
    } else if (tripMode === 'roundTrip') {
      routeLine = `${from} ↔ ${to}`;
      subtitle = `Round-Trip Flight • ${item.flightNumber || ''}`.trim();
      detailRows.push({ label: 'Trip Type', value: 'Round Trip' });
      if (item.flightNumber) detailRows.push({ label: 'Flight Numbers', value: String(item.flightNumber) });
      detailRows.push({ label: 'Route', value: routeLine });
      if (item.selectedDate || item.departureDate)
        detailRows.push({ label: 'Outbound Date', value: String(item.selectedDate || item.departureDate) });
      if (item.returnDate)
        detailRows.push({ label: 'Return Date', value: String(item.returnDate) });
    } else if (item?.isGroupTour) {
    mainTitle = item.title || mainTitle;
    routeLine = `${item.originTerminal || item.origin} → ${item.destinationTerminal || item.destination}`;
    subtitle = `Group Tour Package (${item.memberCount || 30} Members) • Offline Cash Payment`;
    detailRows.push({ label: 'Route', value: routeLine });
    if (item.selectedDate) detailRows.push({ label: 'Start Date', value: String(item.selectedDate) });
    if (item.duration) detailRows.push({ label: 'Duration', value: String(item.duration) });
    detailRows.push({ label: 'Group Size & Rooms', value: `${item.memberCount} Members • ${item.roomsNeeded || 8} Rooms` });
    detailRows.push({ label: 'Payment Mode', value: 'Offline Cash Only (0% Online Fee)' });
    if (Array.isArray(item.expenseItems)) {
      item.expenseItems.forEach((exp: any) => {
        detailRows.push({
          label: exp.title,
          value: `৳${Number(exp.amountBDT || 0).toLocaleString()} (৳${Number(exp.perPersonBDT || 0).toLocaleString()}/p)`,
        });
      });
    }
  } else {
      routeLine = `${from} → ${to}`;
      subtitle = `Flight ${item.flightNumber || firstItemRecord.description || ''}`.trim();
      if (item.flightNumber) detailRows.push({ label: 'Flight Number', value: String(item.flightNumber) });
      detailRows.push({ label: 'Route', value: routeLine });
      if (item.selectedDate || item.departureDate)
        detailRows.push({ label: 'Travel Date', value: String(item.selectedDate || item.departureDate) });
    }
    if (item.departureTime) detailRows.push({ label: 'Departure', value: String(item.departureTime) });
    if (item.arrivalTime) detailRows.push({ label: 'Arrival', value: String(item.arrivalTime) });
    if (item.cabinClass || item.class)
      detailRows.push({ label: 'Cabin Class', value: String(item.cabinClass || item.class) });
    if (item.baggage) detailRows.push({ label: 'Baggage Allowance', value: String(item.baggage) });
  } else if (bookingType === 'HOTEL') {
    mainTitle = item.hotel?.name || item.name || mainTitle;
    const city = item.hotel?.city || item.city || item.location || '';
    routeLine = city || 'Verified Hotel Stay';
    subtitle = item.room?.name || subtitle || 'Deluxe Room';
    if (city) detailRows.push({ label: 'Destination / City', value: String(city) });
    if (item.room?.name) detailRows.push({ label: 'Room Category', value: String(item.room.name) });
    if (item.checkIn) detailRows.push({ label: 'Check-In Date', value: String(item.checkIn) });
    if (item.checkOut) detailRows.push({ label: 'Check-Out Date', value: String(item.checkOut) });
    if (item.nights) detailRows.push({ label: 'Duration', value: `${item.nights} Night(s)` });
    detailRows.push({ label: 'Rooms / Guests', value: `${item.rooms || 1} Room • ${passengers.length} Guest(s)` });
  } else if (bookingType === 'TRAIN') {
    const trainName = item.trainName || mainTitle;
    const trainNum = item.trainNumber ? `#${item.trainNumber}` : '';
    const from = item.fromStation || 'DA';
    const to = item.toStation || '';
    mainTitle = `${trainName} ${trainNum}`.trim();
    routeLine = to ? `${from} → ${to}` : from;
    subtitle = `Bangladesh Railway Intercity • Coach ${item.coachCode || seatsList[0]?.split('-')[0] || 'Selected'}`;
    if (item.trainNumber) detailRows.push({ label: 'Train Number', value: `#${item.trainNumber}` });
    detailRows.push({ label: 'Journey Route', value: routeLine });
    if (item.journeyDate || item.selectedDate)
      detailRows.push({ label: 'Journey Date', value: String(item.journeyDate || item.selectedDate) });
    if (item.classCode || item.coachClass)
      detailRows.push({ label: 'Class', value: String(item.classCode || item.coachClass) });
    if (item.coachCode) detailRows.push({ label: 'Coach', value: String(item.coachCode) });
    if (seatsList.length > 0) detailRows.push({ label: 'Seat Numbers', value: seatsList.join(', ') });
  } else if (bookingType === 'BUS' || bookingType === 'LAUNCH') {
    const operator = item.operator || item.trip?.operator || mainTitle;
    const from = item.fromCity || item.origin || item.from || item.trip?.from || 'Dhaka';
    const to = item.toCity || item.destination || item.to || item.trip?.to || '';
    mainTitle = operator;
    routeLine = to ? `${from} → ${to}` : from;
    subtitle = item.coachType || item.cabinClass || subtitle || bookingType;
    detailRows.push({ label: 'Route', value: routeLine });
    if (item.selectedDate || item.journeyDate)
      detailRows.push({ label: 'Journey Date', value: String(item.selectedDate || item.journeyDate) });
    if (item.departureTime || item.trip?.departureTime)
      detailRows.push({ label: 'Departure Time', value: String(item.departureTime || item.trip?.departureTime) });
    if (item.coachType || item.cabinClass)
      detailRows.push({ label: 'Class / Coach Type', value: String(item.coachType || item.cabinClass) });
    if (item.boardingPoint) detailRows.push({ label: 'Boarding Point', value: String(item.boardingPoint) });
    if (seatsList.length > 0)
      detailRows.push({ label: bookingType === 'LAUNCH' ? 'Cabins / Seats' : 'Seat Numbers', value: seatsList.join(', ') });
  } else if (bookingType === 'VISA') {
    mainTitle = `${item.country || 'International'} ${item.visaType || 'Visa Service'}`.trim();
    routeLine = item.country || 'Visa Processing';
    subtitle = `${item.applicantCount || passengers.length} Applicant(s) • ${item.processingDays || 'Standard'} Processing`;
    if (item.country) detailRows.push({ label: 'Destination Country', value: String(item.country) });
    if (item.visaType) detailRows.push({ label: 'Visa Category', value: String(item.visaType) });
    if (item.processingDays) detailRows.push({ label: 'Processing Window', value: `${item.processingDays}` });
    if (item.travelDate) detailRows.push({ label: 'Intended Travel Date', value: String(item.travelDate) });
    detailRows.push({ label: 'Applicants', value: `${item.applicantCount || passengers.length} Person(s)` });
  } else if (item?.isGroupTour) {
    mainTitle = item.title || mainTitle;
    routeLine = `${item.originTerminal || item.origin} → ${item.destinationTerminal || item.destination}`;
    subtitle = `Group Tour Package (${item.memberCount || 30} Members) • Offline Cash Payment`;
    detailRows.push({ label: 'Route', value: routeLine });
    if (item.selectedDate) detailRows.push({ label: 'Start Date', value: String(item.selectedDate) });
    if (item.duration) detailRows.push({ label: 'Duration', value: String(item.duration) });
    detailRows.push({ label: 'Group Size & Rooms', value: `${item.memberCount} Members • ${item.roomsNeeded || 8} Rooms` });
    detailRows.push({ label: 'Payment Mode', value: 'Offline Cash Only (0% Online Fee)' });
    if (Array.isArray(item.expenseItems)) {
      item.expenseItems.forEach((exp: any) => {
        detailRows.push({
          label: exp.title,
          value: `৳${Number(exp.amountBDT || 0).toLocaleString()} (৳${Number(exp.perPersonBDT || 0).toLocaleString()}/p)`,
        });
      });
    }
  } else {
    mainTitle = item.title || item.package?.title || mainTitle;
    routeLine = item.destination || 'Curated Travel Package';
    if (item.destination) detailRows.push({ label: 'Destination', value: String(item.destination) });
    if (item.duration || item.nights) detailRows.push({ label: 'Duration', value: String(item.duration || `${item.nights} Nights`) });
    if (item.selectedDate || item.travelDate)
      detailRows.push({ label: 'Travel Date', value: String(item.selectedDate || item.travelDate) });
    detailRows.push({ label: 'Travelers', value: `${passengers.length} Person(s)` });
  }

  return {
    pnr,
    bookingType,
    docTitle: getCategoryLabel(bookingType, isPendingIssuance),
    statusLabel: booking?.status || 'CONFIRMED',
    isPendingIssuance,
    ticketNumber: ticketRecord.ticketNumber || `TKT-${pnr}`,
    verificationCode: ticketDoc.verificationCode || ticketRecord.verificationCode || `HV-${pnr.slice(-6)}`,
    issuedAt: booking?.createdAt ? new Date(booking.createdAt).toLocaleString() : new Date().toLocaleString(),
    guestName: booking?.guestName || passengers[0]?.name || 'Valued Traveler',
    guestEmail: booking?.guestEmail || item?.applicantEmail || item?.contactEmail || '—',
    guestPhone: booking?.guestPhone || item?.applicantPhone || item?.contactPhone || '—',
    totalAmount,
    taxAmount,
    convenienceFee,
    discountAmount,
    currency: booking?.currency || 'BDT',
    paymentMethod: paymentRecord.method || paymentRecord.gatewayName || 'SSLCOMMERZ',
    transactionId: paymentRecord.transactionId || `TX-${pnr}`,
    mainTitle,
    subtitle,
    routeLine,
    detailRows,
    seatsOrRooms: seatsList,
    passengers,
    issuerStatement:
      ticketDoc.issuerStatement ||
      ticketRecord.issuerStatement ||
      'Official electronic travel document issued by Horizon Voyages Limited. Valid with government-issued photo ID / Passport.',
  };
}

function buildStandaloneTicketHtml(info: ParsedETicketInfo): string {
  const esc = (str: string) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const detailsGrid = info.detailRows
    .map(
      (r) =>
        `<div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
          <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;">${esc(r.label)}</div>
          <div style="font-size:13px;color:#0f172a;font-weight:700;margin-top:3px;">${esc(r.value)}</div>
        </div>`
    )
    .join('');

  const passengerRows = info.passengers
    .map(
      (p, idx) =>
        `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${idx + 1}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;">${esc(p.name)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${esc(p.seat || 'Assigned')}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${esc(p.idMasked || 'Verified on Profile')}</td>
        </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Horizon Voyages E-Ticket - ${esc(info.pnr)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:#f1f5f9; color:#0f172a; margin:0; padding:24px; }
    .card { max-width:780px; margin:0 auto; background:#fff; border-radius:20px; overflow:hidden; border:1px solid #cbd5e1; box-shadow:0 12px 30px rgba(15,23,42,0.08); }
    .header { background:#0b1f3a; color:#fff; padding:24px 28px; display:flex; justify-content:space-between; align-items:center; border-bottom:4px solid #f97316; }
    .body { padding:24px 28px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:10px; margin-top:14px; }
    table { width:100%; border-collapse:collapse; margin-top:12px; font-size:12px; }
    th { text-align:left; font-size:10px; text-transform:uppercase; color:#64748b; padding:8px 10px; background:#f8fafc; border-bottom:2px solid #e2e8f0; }
    @media print { body { background:#fff; padding:0; } .card { box-shadow:none; border:1px solid #cbd5e1; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div style="font-size:20px;font-weight:900;letter-spacing:-0.02em;">HORIZON <span style="color:#f97316;">VOYAGES</span></div>
        <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">${esc(info.docTitle)}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:10px;text-transform:uppercase;color:#cbd5e1;">PNR / Booking Reference</div>
        <div style="font-size:20px;font-weight:900;font-family:monospace;color:#f97316;">${esc(info.pnr)}</div>
      </div>
    </div>
    <div class="body">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;padding-bottom:16px;border-bottom:1px solid #e2e8f0;">
        <div>
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#ecfdf5;color:#047857;font-size:11px;font-weight:800;">${esc(info.statusLabel)}</span>
          <h2 style="margin:8px 0 4px;font-size:20px;">${esc(info.mainTitle)}</h2>
          <div style="font-size:13px;color:#475569;">${esc(info.subtitle)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:11px;color:#64748b;">Total Paid (${esc(info.currency)})</div>
          <div style="font-size:22px;font-weight:900;color:#ea580c;">৳${info.totalAmount.toLocaleString()}</div>
          <div style="font-size:11px;color:#64748b;font-family:monospace;">Tx: ${esc(info.transactionId)}</div>
        </div>
      </div>
      <div class="grid">${detailsGrid}</div>
      <h3 style="margin:20px 0 6px;font-size:12px;text-transform:uppercase;color:#334155;">Passenger &amp; Contact Information</h3>
      <div style="font-size:12px;color:#475569;margin-bottom:8px;">Contact: <strong>${esc(info.guestName)}</strong> &bull; ${esc(info.guestEmail)} &bull; ${esc(info.guestPhone)}</div>
      <table>
        <thead><tr><th>#</th><th>Passenger Name</th><th>Seat / Cabin</th><th>ID / Document</th></tr></thead>
        <tbody>${passengerRows}</tbody>
      </table>
      <div style="margin-top:20px;padding:12px 14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11px;color:#475569;">
        <strong>Verification &amp; Compliance:</strong> Ticket ${esc(info.ticketNumber)} &bull; Verify Code ${esc(info.verificationCode)} &bull; Issued ${esc(info.issuedAt)}<br/>
        ${esc(info.issuerStatement)}<br/>
        ${esc(APP_CONFIG.brandName)} &bull; Civil Aviation License: ${esc(APP_CONFIG.civilAviationLicense)} &bull; Hotline: ${esc(APP_CONFIG.hotline)}
      </div>
    </div>
  </div>
</body>
</html>`;
}

function getProductBadgeIcon(bookingType: string) {
  switch (bookingType) {
    case 'FLIGHT':
      return <Plane className="w-5 h-5 text-brand-orange" />;
    case 'HOTEL':
      return <Building2 className="w-5 h-5 text-brand-teal" />;
    case 'BUS':
      return <Bus className="w-5 h-5 text-blue-500" />;
    case 'LAUNCH':
      return <Ship className="w-5 h-5 text-cyan-500" />;
    case 'TRAIN':
      return <Train className="w-5 h-5 text-emerald-500" />;
    case 'VISA':
      return <FileCheck2 className="w-5 h-5 text-purple-500" />;
    default:
      return <Palmtree className="w-5 h-5 text-emerald-500" />;
  }
}

export function ETicketModal({
  isOpen,
  onClose,
  booking,
}: {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
}) {
  const { currency, locale } = useTranslation();

  if (!isOpen || !booking) return null;

  const info = extractETicketInfo(booking);

  const handleDownloadTicketFile = () => {
    const htmlContent = buildStandaloneTicketHtml(info);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${info.pnr}-HorizonVoyages-ETicket.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm overflow-y-auto print:bg-white print:p-0 print:static">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[94vh] flex flex-col print:max-h-none print:shadow-none print:border-none">
        {/* Top Modal Action Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between gap-2 no-print shrink-0">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            {getProductBadgeIcon(info.bookingType)}
            <span>Official E-Ticket Preview</span>
            <span className="font-mono text-brand-navy bg-slate-200/70 px-2 py-0.5 rounded-md">
              {info.pnr}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTicketFile}
              className="px-3.5 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save E-Ticket File</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close E-Ticket preview"
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-200/70 text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable E-Ticket Body */}
        <div className="overflow-y-auto flex-1 print:overflow-visible">
          {/* Official Ticket Header */}
          <div className="bg-brand-navy text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-4 border-brand-orange">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xl tracking-tight">HORIZON</span>
                <span className="font-bold text-xl text-brand-orange">VOYAGES</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">{info.docTitle}</p>
            </div>

            <div className="sm:text-right">
              <span className="text-[10px] text-slate-300 uppercase tracking-wider block">
                PNR / Booking Reference
              </span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-brand-orange">
                {info.pnr}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {/* Headline Summary & Paid Amount */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold uppercase">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{info.statusLabel}</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    Ticket: {info.ticketNumber}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-brand-navy">{info.mainTitle}</h2>
                {info.subtitle && <p className="text-xs text-slate-600">{info.subtitle}</p>}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 sm:text-right shrink-0">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Total Paid
                </span>
                <span className="text-xl font-black text-brand-orange">
                  {formatPrice(info.totalAmount, currency, locale)}
                </span>
                <span className="block text-[10px] font-mono text-slate-500">
                  {info.paymentMethod} • {info.transactionId}
                </span>
              </div>
            </div>

            {/* Itinerary / Reservation Full Details Grid */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                <span>Reservation & Itinerary Details</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {info.detailRows.map((row) => (
                  <div
                    key={row.label}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                  >
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      {row.label}
                    </span>
                    <strong className="text-xs sm:text-sm text-slate-900 mt-0.5 block break-words">
                      {row.value}
                    </strong>
                  </div>
                ))}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Issued At
                  </span>
                  <strong className="text-xs text-slate-800 mt-0.5 block">{info.issuedAt}</strong>
                </div>
              </div>
            </div>

            {/* Lead Passenger & Seats Manifest */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-brand-teal" />
                <span>Passenger & Contact Details</span>
              </h3>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex flex-wrap items-center gap-x-6 gap-y-1.5 mb-3">
                <span>
                  <strong className="text-slate-900">Contact Name:</strong> {info.guestName}
                </span>
                <span>
                  <strong className="text-slate-900">Email:</strong> {info.guestEmail}
                </span>
                <span>
                  <strong className="text-slate-900">Mobile:</strong> {info.guestPhone}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="px-3.5 py-2.5">#</th>
                      <th className="px-3.5 py-2.5">Passenger / Guest</th>
                      <th className="px-3.5 py-2.5">Seat / Cabin / Room</th>
                      <th className="px-3.5 py-2.5">ID / Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {info.passengers.map((p, idx) => (
                      <tr key={idx} className="bg-white">
                        <td className="px-3.5 py-2.5 font-mono text-slate-500">{idx + 1}</td>
                        <td className="px-3.5 py-2.5 font-bold text-slate-900">{p.name}</td>
                        <td className="px-3.5 py-2.5 font-mono font-bold text-brand-navy">
                          {p.seat || 'Assigned'}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-slate-600">
                          {p.idMasked || 'Verified on Profile'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Fare & Fees Summary */}
            {(info.taxAmount > 0 || info.convenienceFee > 0 || info.discountAmount > 0) && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                  <CreditCard className="w-3.5 h-3.5 text-brand-orange" />
                  <span>Fare & Payment Breakdown</span>
                </div>
                {info.taxAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {info.bookingType === 'TRAIN'
                        ? 'Train Service Fee (৳20/ticket):'
                        : 'Taxes & Service Charges:'}
                    </span>
                    <span className="font-semibold">{formatPrice(info.taxAmount, currency, locale)}</span>
                  </div>
                )}
                {info.convenienceFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Gateway Fee:</span>
                    <span className="font-semibold">{formatPrice(info.convenienceFee, currency, locale)}</span>
                  </div>
                )}
                {info.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Promo Discount:</span>
                    <span>-{formatPrice(info.discountAmount, currency, locale)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 border-t border-slate-200 font-extrabold text-brand-navy">
                  <span>Total Paid:</span>
                  <span className="text-brand-orange">{formatPrice(info.totalAmount, currency, locale)}</span>
                </div>
              </div>
            )}

            {/* Verification & Regulatory Footer */}
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Verified Electronic Travel Document</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{info.issuerStatement}</p>
                <p className="text-[10px] text-slate-500">
                  Civil Aviation License: {APP_CONFIG.civilAviationLicense} • Helpline: {APP_CONFIG.hotline}
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-emerald-200 shrink-0">
                <QrCode className="w-7 h-7 text-brand-navy" />
                <div className="text-[10px] font-mono text-slate-600">
                  <span className="block font-bold text-slate-900">{info.verificationCode}</span>
                  <span>Verified</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ETicketModal;
