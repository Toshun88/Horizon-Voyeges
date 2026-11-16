'use client';

import React, { useRef } from 'react';
import { Printer, Copy, X, CheckCircle, AlertTriangle } from 'lucide-react';

interface PrintTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentData: {
    bookingReference: string;
    saleNumber?: string;
    bookingType: string;
    productTitle?: string;
    totalAmountBDT: number;
    paymentMethod: string;
    amountReceivedBDT?: number;
    changeDueBDT?: number;
    customerName: string;
    customerPhone: string;
    ticketNumber?: string;
    verificationCode?: string;
    issuerStatement?: string;
    watermark?: string | null;
    htmlSnapshot?: string;
    travelers?: any[];
    item?: any;
    issuedAt?: string;
    operatorName?: string;
    counterCode?: string;
    branchName?: string;
  };
  onReprint?: (reason: string) => void;
  isReprint?: boolean;
}

export function PrintTicketModal({
  isOpen,
  onClose,
  documentData,
  onReprint,
  isReprint = false,
}: PrintTicketModalProps) {
  const [printFormat, setPrintFormat] = React.useState<'THERMAL_80MM' | 'LASER_A4'>('THERMAL_80MM');
  const [reprintReason, setReprintReason] = React.useState('');
  const [showReasonBox, setShowReasonBox] = React.useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmReprint = () => {
    if (onReprint && reprintReason.trim().length >= 5) {
      onReprint(reprintReason.trim());
      setShowReasonBox(false);
    }
  };

  const dateFormatted = documentData.issuedAt
    ? new Date(documentData.issuedAt).toLocaleString('en-GB')
    : new Date().toLocaleString('en-GB');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
        {/* Header (No-Print) */}
        <div className="flex items-center justify-between p-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold">
              {documentData.watermark ? `${documentData.watermark} - ` : ''}Counter Ticket & Receipt
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-slate-800 rounded-lg p-1 text-xs">
              <button
                type="button"
                onClick={() => setPrintFormat('THERMAL_80MM')}
                className={`px-3 py-1 rounded font-medium transition ${
                  printFormat === 'THERMAL_80MM' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300'
                }`}
              >
                80mm Thermal
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('LASER_A4')}
                className={`px-3 py-1 rounded font-medium transition ${
                  printFormat === 'LASER_A4' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300'
                }`}
              >
                A4 Laser
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar (No-Print) */}
        <div className="p-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Printer className="w-4 h-4" /> Print Document
            </button>
            {onReprint && !showReasonBox && (
              <button
                type="button"
                onClick={() => setShowReasonBox(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-sm font-medium transition"
              >
                <Copy className="w-4 h-4" /> Reprint Duplicate
              </button>
            )}
          </div>

          <span className="text-xs text-slate-500 font-mono">PNR: {documentData.bookingReference}</span>
        </div>

        {/* Reprint Reason Input Box (No-Print) */}
        {showReasonBox && (
          <div className="p-3 bg-amber-50 border-b border-amber-200 print:hidden flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Enter Mandatory Reason for Duplicate Ticket Reprint:
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Thermal paper jam / Customer requested physical copy"
                value={reprintReason}
                onChange={(e) => setReprintReason(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs border border-amber-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
              />
              <button
                type="button"
                disabled={reprintReason.trim().length < 5}
                onClick={handleConfirmReprint}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded text-xs font-semibold"
              >
                Issue Duplicate
              </button>
              <button
                type="button"
                onClick={() => setShowReasonBox(false)}
                className="px-2 py-1.5 text-slate-600 hover:bg-slate-200 rounded text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Printable Content Area */}
        <div ref={printAreaRef} className="flex-1 overflow-y-auto p-6 bg-slate-50 flex justify-center">
          {printFormat === 'THERMAL_80MM' ? (
            /* 80mm ESC/POS Thermal Layout */
            <div className="w-[300px] bg-white p-4 shadow-md text-slate-900 font-mono text-xs border border-dashed border-slate-300 print:w-full print:p-0 print:shadow-none print:border-none">
              {/* Duplicate Watermark */}
              {documentData.watermark && (
                <div className="text-center font-bold text-sm border-2 border-red-600 text-red-600 py-1 mb-2 tracking-widest uppercase">
                  *** {documentData.watermark} ***
                </div>
              )}

              {/* Header */}
              <div className="text-center pb-2 border-b border-dashed border-slate-400">
                <h1 className="font-bold text-sm tracking-wider">HORIZON VOYAGES</h1>
                <p className="text-[10px] text-slate-600">Travel & Ticketing Services Ltd.</p>
                <p className="text-[10px] text-slate-600">{documentData.branchName || 'Gulshan Counter, Dhaka'}</p>
                <p className="text-[10px] text-slate-600">Hotline: +8801675360022</p>
              </div>

              {/* Transaction Metadata */}
              <div className="py-2 border-b border-dashed border-slate-400 text-[11px] space-y-0.5">
                <div className="flex justify-between">
                  <span>DATE:</span> <span>{dateFormatted}</span>
                </div>
                <div className="flex justify-between">
                  <span>PNR:</span> <span className="font-bold">{documentData.bookingReference}</span>
                </div>
                {documentData.saleNumber && (
                  <div className="flex justify-between">
                    <span>SALE #:</span> <span>{documentData.saleNumber}</span>
                  </div>
                )}
                {documentData.counterCode && (
                  <div className="flex justify-between">
                    <span>COUNTER:</span> <span>{documentData.counterCode}</span>
                  </div>
                )}
                {documentData.operatorName && (
                  <div className="flex justify-between">
                    <span>STAFF:</span> <span>{documentData.operatorName}</span>
                  </div>
                )}
              </div>

              {/* Customer Info */}
              <div className="py-2 border-b border-dashed border-slate-400 text-[11px] space-y-0.5">
                <div className="flex justify-between">
                  <span>CUSTOMER:</span> <span className="font-semibold">{documentData.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span>PHONE:</span> <span>{documentData.customerPhone}</span>
                </div>
              </div>

              {/* Product Info */}
              <div className="py-2 border-b border-dashed border-slate-400 text-[11px] space-y-1">
                <div className="font-bold text-xs uppercase">{documentData.bookingType} TICKET</div>
                <div>{documentData.productTitle || `${documentData.bookingType} Journey`}</div>
                {documentData.item?.seats && (
                  <div className="flex justify-between">
                    <span>SEAT(S):</span>
                    <span className="font-bold">
                      {Array.isArray(documentData.item.seats)
                        ? documentData.item.seats.map((s: any) => s.seatNumber || s).join(', ')
                        : documentData.item.seats}
                    </span>
                  </div>
                )}
                {documentData.item?.coachType && (
                  <div className="flex justify-between">
                    <span>CLASS:</span> <span>{documentData.item.coachType}</span>
                  </div>
                )}
                {documentData.item?.departureTime && (
                  <div className="flex justify-between">
                    <span>DEPARTURE:</span> <span>{documentData.item.departureTime}</span>
                  </div>
                )}
              </div>

              {/* Financial Breakdown */}
              <div className="py-2 border-b border-dashed border-slate-400 text-[11px] space-y-0.5">
                <div className="flex justify-between text-xs font-bold pt-1 border-t border-slate-300">
                  <span>TOTAL FARE:</span>
                  <span>৳ {documentData.totalAmountBDT.toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>PAYMENT METHOD:</span>
                  <span className="font-semibold">{documentData.paymentMethod}</span>
                </div>
                {documentData.amountReceivedBDT !== undefined && (
                  <div className="flex justify-between">
                    <span>TENDERED CASH:</span>
                    <span>৳ {documentData.amountReceivedBDT.toLocaleString()}</span>
                  </div>
                )}
                {documentData.changeDueBDT !== undefined && documentData.changeDueBDT > 0 && (
                  <div className="flex justify-between font-bold text-emerald-800">
                    <span>CHANGE DUE:</span>
                    <span>৳ {documentData.changeDueBDT.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Verification & Barcode representation */}
              <div className="text-center py-3 space-y-1">
                <div className="text-[10px] tracking-widest font-mono font-bold bg-slate-100 py-1">
                  * {documentData.bookingReference} *
                </div>
                {documentData.verificationCode && (
                  <p className="text-[9px] text-slate-500">Security Code: {documentData.verificationCode}</p>
                )}
                <p className="text-[9px] text-slate-600 italic">
                  {documentData.issuerStatement ||
                    'Please present this ticket at boarding counter 20 minutes before departure.'}
                </p>
                <p className="text-[8px] text-slate-400 pt-1">Thank you for choosing Horizon Voyages!</p>
              </div>
            </div>
          ) : (
            /* A4 Full Document Layout */
            <div className="w-full max-w-xl bg-white p-8 shadow-md text-slate-900 border border-slate-200 text-sm print:shadow-none print:border-none print:p-0">
              {documentData.watermark && (
                <div className="text-center font-bold text-lg border-2 border-red-600 text-red-600 py-2 mb-4 tracking-widest uppercase">
                  *** {documentData.watermark} ***
                </div>
              )}

              <div className="flex justify-between items-start border-b border-slate-300 pb-4">
                <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">HORIZON VOYAGES</h1>
                  <p className="text-xs text-slate-600">Travel & Ticketing Services Ltd. (CAAB AT/3891/2024)</p>
                  <p className="text-xs text-slate-600">
                    {documentData.branchName || 'Gulshan Flagship Counter, Level 4, Plot 12, Gulshan Avenue, Dhaka'}
                  </p>
                  <p className="text-xs text-slate-600">24/7 Hotline: +8801675360022</p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-slate-500 uppercase">OFFICIAL COUNTER TICKET</div>
                  <div className="text-lg font-black text-blue-950 font-mono">{documentData.bookingReference}</div>
                  <div className="text-xs text-slate-500">{dateFormatted}</div>
                </div>
              </div>

              {/* Customer & Trip Grid */}
              <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block uppercase font-bold text-[10px]">Customer Details</span>
                  <p className="font-bold text-sm text-slate-900">{documentData.customerName}</p>
                  <p className="text-slate-700">{documentData.customerPhone}</p>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block uppercase font-bold text-[10px]">Counter Details</span>
                  <p className="font-semibold text-slate-900">{documentData.counterCode || 'Counter 01'}</p>
                  <p className="text-slate-700">Staff: {documentData.operatorName || 'Duty Staff'}</p>
                </div>
              </div>

              {/* Journey Specifications */}
              <div className="py-4 border-b border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Service Category:</span>
                  <span className="font-bold uppercase">{documentData.bookingType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service Description:</span>
                  <span className="font-bold">{documentData.productTitle || `${documentData.bookingType} Journey`}</span>
                </div>
                {documentData.item?.seats && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reserved Seats:</span>
                    <span className="font-bold font-mono">
                      {Array.isArray(documentData.item.seats)
                        ? documentData.item.seats.map((s: any) => s.seatNumber || s).join(', ')
                        : documentData.item.seats}
                    </span>
                  </div>
                )}
                {documentData.item?.departureTime && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Departure Schedule:</span>
                    <span className="font-bold">{documentData.item.departureTime}</span>
                  </div>
                )}
              </div>

              {/* Financials Table */}
              <div className="py-4 border-b border-slate-200">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 text-slate-500 text-left">
                      <th className="py-1">Description</th>
                      <th className="py-1 text-right">Amount (BDT)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2">Base Fare & Service Charges</td>
                      <td className="py-2 text-right font-medium">
                        ৳ {documentData.totalAmountBDT.toLocaleString()}
                      </td>
                    </tr>
                    <tr className="font-bold text-sm bg-slate-50">
                      <td className="py-2 px-2">Total Amount Paid</td>
                      <td className="py-2 px-2 text-right text-blue-950">
                        ৳ {documentData.totalAmountBDT.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="pt-4 flex justify-between items-end text-[10px] text-slate-500">
                <div>
                  <p className="font-bold text-slate-700">Terms & Passenger Guidelines:</p>
                  <p>
                    {documentData.issuerStatement ||
                      'Present this voucher and a valid National ID or Passport at the boarding gate.'}
                  </p>
                  {documentData.verificationCode && (
                    <p className="pt-1 font-mono">Security Hash: {documentData.verificationCode}</p>
                  )}
                </div>
                <div className="text-center font-mono">
                  <div className="border border-slate-300 p-2 text-xs font-bold">
                    {documentData.bookingReference}
                  </div>
                  <span className="text-[9px]">Authorized Agent Copy</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
