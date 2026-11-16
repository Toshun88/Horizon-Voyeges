'use client';

import React, { useState } from 'react';
import { Search, RotateCcw, Copy, Ban, AlertCircle, CheckCircle, X, ShieldAlert } from 'lucide-react';

interface LookupRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReprintSuccess: (documentData: any) => void;
  onRefundSuccess: (refundSummary: any) => void;
}

export function LookupRefundModal({
  isOpen,
  onClose,
  onReprintSuccess,
  onRefundSuccess,
}: LookupRefundModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Mode: 'VIEW' | 'REFUND' | 'VOID' | 'REPRINT'
  const [modalMode, setModalMode] = useState<'VIEW' | 'REFUND' | 'VOID' | 'REPRINT'>('VIEW');
  const [actionReason, setActionReason] = useState('');
  const [refundMethod, setRefundMethod] = useState<'CASH' | 'ORIGINAL' | 'CREDIT_WALLET'>('CASH');
  const [supervisorPin, setSupervisorPin] = useState('');
  const [requiresSupervisor, setRequiresSupervisor] = useState(false);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/counter/bookings/lookup?query=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (data.success) {
        setResults(data.bookings || []);
        if (data.bookings.length === 1) {
          setSelectedBooking(data.bookings[0]);
        }
      } else {
        setErrorMsg(data.error || 'Lookup failed');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Lookup network error');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleReprintSubmit = async () => {
    if (!selectedBooking || actionReason.trim().length < 5) {
      setErrorMsg('Please enter a detailed reprint reason.');
      return;
    }
    setActionLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/counter/tickets/reprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: selectedBooking.bookingReference,
          reason: actionReason.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Duplicate ticket generated!');
        onReprintSuccess({
          ...selectedBooking,
          ...data.data,
          watermark: 'DUPLICATE COPY',
        });
        onClose();
      } else {
        setErrorMsg(data.error || 'Failed to reprint');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Error reprinting ticket');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefundSubmit = async () => {
    if (!selectedBooking || actionReason.trim().length < 5) {
      setErrorMsg('Please enter a detailed cancellation explanation.');
      return;
    }
    setActionLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/counter/bookings/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingReference: selectedBooking.bookingReference,
          refundMethod,
          reason: actionReason.trim(),
          deductionPercent: selectedBooking.refundEstimate?.estimatedDeductionPercent || 10,
          supervisorPin: supervisorPin.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message);
        onRefundSuccess(data.data);
        onClose();
      } else {
        if (data.requiresSupervisor) {
          setRequiresSupervisor(true);
        }
        setErrorMsg(data.error || 'Refund rejected');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Refund error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVoidSubmit = async () => {
    if (!selectedBooking?.counterSale?.saleNumber || actionReason.trim().length < 5) {
      setErrorMsg('Detailed void reason required.');
      return;
    }
    if (!supervisorPin) {
      setErrorMsg('Supervisor PIN is mandatory to void a sale.');
      return;
    }
    setActionLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/counter/sales/void', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          saleNumber: selectedBooking.counterSale.saleNumber,
          reason: actionReason.trim(),
          supervisorPin: supervisorPin.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message);
        onClose();
      } else {
        setErrorMsg(data.error || 'Void failed');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Void network error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 border border-slate-200 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-blue-950" />
            <h2 className="text-lg font-bold text-slate-900">Booking Lookup, Reprint & Refund</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-3 flex gap-2">
          <input
            type="text"
            placeholder="Search PNR (e.g. HV-6505), Phone (017...), Passenger Name or Barcode"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-950 focus:outline-none"
          />
          <button
            type="submit"
            disabled={searchLoading}
            className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white rounded-xl text-sm font-bold transition disabled:opacity-50"
          >
            {searchLoading ? 'Searching...' : 'Lookup'}
          </button>
        </form>

        {errorMsg && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="mt-3 flex-1 overflow-y-auto space-y-3">
          {/* Results list if multiple */}
          {!selectedBooking && results.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Found {results.length} Bookings</span>
              {results.map((b) => (
                <div
                  key={b.id}
                  onClick={() => {
                    setSelectedBooking(b);
                    setModalMode('VIEW');
                  }}
                  className="p-3 bg-slate-50 hover:bg-amber-50/60 border border-slate-200 rounded-xl cursor-pointer transition flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-950">{b.bookingReference}</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-900 text-[10px] rounded font-bold uppercase">
                        {b.bookingType}
                      </span>
                      <span className="text-xs text-slate-700 font-semibold">{b.customerName}</span>
                    </div>
                    <span className="text-[11px] text-slate-500">{b.customerPhone} • {new Date(b.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-slate-900">৳ {b.totalAmountBDT.toLocaleString()}</span>
                    <span className="block text-[10px] text-emerald-700 font-bold uppercase">{b.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Selected Booking View */}
          {selectedBooking && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
              <div className="flex justify-between items-start pb-3 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black font-mono text-blue-950">
                      {selectedBooking.bookingReference}
                    </span>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-900 text-xs rounded font-bold uppercase">
                      {selectedBooking.bookingType}
                    </span>
                    <span className={`px-2 py-0.5 text-xs rounded font-bold uppercase ${
                      selectedBooking.status === 'REFUNDED' || selectedBooking.status === 'CANCELLED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {selectedBooking.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Customer: <span className="font-bold text-slate-900">{selectedBooking.customerName}</span> (
                    {selectedBooking.customerPhone})
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 uppercase font-bold block">Fare Paid</span>
                  <span className="text-lg font-black text-slate-900 font-mono">
                    ৳ {selectedBooking.totalAmountBDT.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Action Mode Switcher */}
              {modalMode === 'VIEW' && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('REPRINT');
                      setActionReason('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg transition"
                  >
                    <Copy className="w-4 h-4 text-blue-900" /> Reprint Ticket
                  </button>

                  {selectedBooking.isEligibleForRefund && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('REFUND');
                        setActionReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg transition"
                    >
                      <RotateCcw className="w-4 h-4" /> Cancel & Refund
                    </button>
                  )}

                  {selectedBooking.counterSale && selectedBooking.isEligibleForRefund && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('VOID');
                        setActionReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition"
                    >
                      <Ban className="w-4 h-4" /> Void Sale (15m Window)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedBooking(null)}
                    className="ml-auto px-3 py-2 text-xs text-slate-500 hover:text-slate-800"
                  >
                    Back to Results
                  </button>
                </div>
              )}

              {/* REPRINT FORM */}
              {modalMode === 'REPRINT' && (
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Copy className="w-4 h-4 text-blue-900" />
                    Reprint Duplicate Ticket
                  </h3>
                  <p className="text-xs text-slate-500">
                    A "DUPLICATE COPY" watermark will appear across the ticket. Please enter the reason for audit.
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="Reprint Reason (e.g. Paper Jam / Passenger Lost Original)"
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-950 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={actionLoading || actionReason.trim().length < 5}
                      onClick={handleReprintSubmit}
                      className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-white text-xs font-bold rounded-lg disabled:opacity-50"
                    >
                      {actionLoading ? 'Printing...' : 'Confirm Reprint'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMode('VIEW')}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* REFUND FORM */}
              {modalMode === 'REFUND' && (
                <div className="p-4 bg-white border border-amber-200 rounded-xl space-y-3">
                  <h3 className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-amber-600" />
                    Process Stepped Refund & Credit Note
                  </h3>

                  {/* Refund Breakdown Card */}
                  <div className="p-3 bg-amber-50 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Original Fare:</span>
                      <span className="font-bold">৳ {selectedBooking.totalAmountBDT.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-red-700">
                      <span>
                        Cancellation Deduction ({selectedBooking.refundEstimate?.estimatedDeductionPercent}% per Rules):
                      </span>
                      <span>- ৳ {selectedBooking.refundEstimate?.deductionBDT.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm text-emerald-800 pt-1 border-t border-amber-200">
                      <span>Refund Amount to Customer:</span>
                      <span>৳ {selectedBooking.refundEstimate?.refundableBDT.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Tender Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Refund Disbursed Via:
                    </label>
                    <select
                      value={refundMethod}
                      onChange={(e: any) => setRefundMethod(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-medium"
                    >
                      <option value="CASH">Cash From Active Drawer</option>
                      <option value="ORIGINAL">Original MFS/Card Gateway</option>
                      <option value="CREDIT_WALLET">Customer Credit Wallet</option>
                    </select>
                  </div>

                  {/* Reason */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Cancellation Reason (Mandatory):
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Passenger journey rescheduled / Emergency medical cancellation"
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  {/* Supervisor PIN if required */}
                  {(requiresSupervisor || (selectedBooking.refundEstimate?.refundableBDT || 0) > 2000) && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs space-y-1">
                      <span className="font-bold text-red-900 block">
                        Supervisor Approval Required (Refund &gt; ৳2,000)
                      </span>
                      <input
                        type="password"
                        maxLength={6}
                        placeholder="Supervisor 4-digit PIN"
                        value={supervisorPin}
                        onChange={(e) => setSupervisorPin(e.target.value)}
                        className="w-full px-3 py-1 bg-white border border-red-300 rounded text-center tracking-widest font-mono"
                      />
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      disabled={actionLoading || actionReason.trim().length < 5}
                      onClick={handleRefundSubmit}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg disabled:opacity-50"
                    >
                      {actionLoading ? 'Processing...' : 'Disburse Refund & Issue Credit Note'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMode('VIEW')}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* VOID FORM */}
              {modalMode === 'VOID' && (
                <div className="p-4 bg-white border border-red-200 rounded-xl space-y-3">
                  <h3 className="text-sm font-bold text-red-900 flex items-center gap-1.5">
                    <Ban className="w-4 h-4 text-red-600" />
                    Immediate Sale Void (Supervisor Sign-off Required)
                  </h3>
                  <p className="text-xs text-red-700">
                    Voiding completely reverses the transaction and frees all locked seats. Must be executed within 15 minutes of sale.
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="Void Reason (e.g. Wrong customer name entered / Customer immediately changed mind)"
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-red-300 rounded-lg"
                  />
                  <input
                    type="password"
                    maxLength={6}
                    required
                    placeholder="Supervisor 4-digit PIN (Mandatory)"
                    value={supervisorPin}
                    onChange={(e) => setSupervisorPin(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-red-300 rounded-lg text-center tracking-widest font-mono"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={actionLoading || actionReason.trim().length < 5 || !supervisorPin}
                      onClick={handleVoidSubmit}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg disabled:opacity-50"
                    >
                      {actionLoading ? 'Voiding...' : 'Authorize Void Sale'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMode('VIEW')}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
