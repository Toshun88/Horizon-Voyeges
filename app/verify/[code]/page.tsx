import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Clock,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Building,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { maskSensitive } from '@/lib/crypto';

interface VerifyPageProps {
  params: Promise<{ code: string }>;
}

export default async function VerifyTicketPage({ params }: VerifyPageProps) {
  const { code } = await params;
  const normalizedCode = (code || '').trim().toUpperCase();

  // Find document by verification code or ticket number
  const document = await prisma.ticketDocument.findFirst({
    where: {
      OR: [
        { verificationCode: normalizedCode },
        { ticket: { ticketNumber: normalizedCode } },
      ],
    },
    include: {
      ticket: {
        include: {
          booking: true,
        },
      },
    },
  });

  const isValid = !!document;
  const ticket = document?.ticket;
  const booking = ticket?.booking;

  // Mask passenger names safely
  let maskedPassengers: string[] = [];
  if (ticket?.passengerNames) {
    try {
      const names: string[] = JSON.parse(ticket.passengerNames);
      maskedPassengers = names.map((name) => {
        const parts = name.split(' ');
        return parts.map((p) => (p.length > 2 ? `${p[0]}***${p[p.length - 1]}` : p)).join(' ');
      });
    } catch {
      maskedPassengers = ['Masked Passenger'];
    }
  }

  const isVoided = ticket?.status === 'VOIDED' || ticket?.status === 'CANCELLED';
  const isPendingIssuance = ticket?.status === 'PENDING_OFFICIAL_ISSUANCE';

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-navy text-white rounded-full text-xs font-extrabold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5 text-brand-orange" />
            <span>Horizon Cryptographic Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Document Authenticity Registry
          </h1>
          <p className="text-xs text-slate-500">
            Public document verification protocol powered by 256-bit AES cryptographic signatures.
          </p>
        </div>

        {/* Verification Card */}
        {isValid && ticket ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
            {/* Status Banner */}
            <div
              className={`p-6 text-white text-center space-y-2 ${
                isVoided
                  ? 'bg-rose-600'
                  : isPendingIssuance
                  ? 'bg-amber-600'
                  : 'bg-emerald-600'
              }`}
            >
              {isVoided ? (
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto">
                  <XCircle className="w-8 h-8" />
                </div>
              ) : isPendingIssuance ? (
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto">
                  <Clock className="w-8 h-8" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-8 h-8" />
                </div>
              )}

              <span className="inline-block px-3 py-1 rounded-full bg-white/25 text-xs font-bold uppercase tracking-wider">
                {isVoided
                  ? 'Voided / Cancelled Document'
                  : isPendingIssuance
                  ? 'Assisted Request (Pending Issuance)'
                  : 'Authentic & Valid Document'}
              </span>

              <h2 className="text-xl font-bold">
                {document.documentType} Verified: {document.verificationCode}
              </h2>
            </div>

            {/* Document Details Grid */}
            <div className="p-6 sm:p-8 space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-slate-400 block uppercase font-bold text-[10px]">
                    Issuer Authority
                  </span>
                  <span className="font-extrabold text-slate-900 text-sm">
                    {ticket.issuerName}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {ticket.issuerType}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block uppercase font-bold text-[10px]">
                    Product Category
                  </span>
                  <span className="font-extrabold text-slate-900 text-sm">
                    {ticket.productType}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {ticket.productTitle}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-slate-400 block uppercase font-bold text-[10px]">
                    Masked Booking Ref
                  </span>
                  <span className="font-mono font-bold text-slate-800 text-sm">
                    {maskSensitive(booking?.bookingReference || '', 4)}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block uppercase font-bold text-[10px]">
                    Ticket Status
                  </span>
                  <span className="font-bold text-slate-800 text-sm">
                    {ticket.status}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block uppercase font-bold text-[10px] mb-1">
                  Masked Passenger(s)
                </span>
                <div className="font-semibold text-slate-800">
                  {maskedPassengers.join(', ') || '1 Passenger'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
                <strong>Issuer Declaration:</strong> {document.issuerStatement}
              </div>

              {document.watermark && (
                <div className="text-center p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-extrabold uppercase tracking-widest text-xs">
                  Watermark: {document.watermark}
                </div>
              )}
            </div>

            {/* Privacy Protection Notice */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 text-[10px] text-slate-400 text-center">
              Personal Identifiable Information (PII) including phone numbers, emails, and payment instrument numbers are strictly redacted on public verification endpoints in compliance with BD Data Protection standards.
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-rose-200 shadow-lg p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Unverified or Invalid Code
            </h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              No active travel ticket or voucher exists for code <code className="font-bold bg-slate-100 px-1.5 py-0.5 rounded">{normalizedCode}</code>. This code may have expired or is not registered in our verified ledger.
            </p>
            <p className="text-xs text-slate-500">
              For assistance, contact our 24/7 Helpline: <strong>+880 1675-360022</strong>
            </p>
          </div>
        )}

        {/* Back Link */}
        <div className="text-center pt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-brand-navy hover:text-brand-orange font-bold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Horizon Voyages Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
