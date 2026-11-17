'use client';

import React, { useState } from 'react';
import { LogOut, AlertTriangle, ShieldCheck, CheckCircle2, X } from 'lucide-react';
import { DenominationBreakdown, calculateDenominationTotalPaisa } from '@/lib/counter/denominationTypes';

interface CloseShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  shiftData: {
    id: string;
    counterName: string;
    branchName: string;
    openingCashBDT: number;
    expectedCashBDT: number;
  };
  onCloseShift: (params: {
    shiftId: string;
    denominations: Partial<DenominationBreakdown>;
    closingNotes?: string;
    varianceReason?: string;
    supervisorPin?: string;
  }) => Promise<{ success: boolean; error?: string; requiresReason?: boolean; requiresSupervisor?: boolean }>;
}

export function CloseShiftModal({ isOpen, onClose, shiftData, onCloseShift }: CloseShiftModalProps) {
  const [denominations, setDenominations] = useState<Partial<DenominationBreakdown>>({
    notes1000: 0,
    notes500: 0,
    notes200: 0,
    notes100: 0,
    notes50: 0,
    notes20: 0,
    notes10: 0,
    coins5: 0,
    coins2: 0,
    coins1: 0,
  });
  const [closingNotes, setClosingNotes] = useState('');
  const [varianceReason, setVarianceReason] = useState('');
  const [supervisorPin, setSupervisorPin] = useState('');
  const [requiresSupervisor, setRequiresSupervisor] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleDenomChange = (key: keyof DenominationBreakdown, valStr: string) => {
    const val = Math.max(0, parseInt(valStr, 10) || 0);
    setDenominations((prev) => ({ ...prev, [key]: val }));
  };

  const countedPaisa = calculateDenominationTotalPaisa(denominations);
  const countedBDT = countedPaisa / 100;
  const expectedBDT = shiftData.expectedCashBDT || 0;
  const varianceBDT = countedBDT - expectedBDT;
  const hasVariance = varianceBDT !== 0;
  const isHighVariance = Math.abs(varianceBDT) > 500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasVariance && varianceReason.trim().length < 5) {
      setErrorMsg('Please enter a detailed explanation reason for the cash variance.');
      return;
    }
    if (isHighVariance && !supervisorPin) {
      setRequiresSupervisor(true);
      setErrorMsg('High cash variance (> ৳500) requires supervisor approval PIN.');
      return;
    }

    setErrorMsg('');
    setLoading(true);
    try {
      const res = await onCloseShift({
        shiftId: shiftData.id,
        denominations,
        closingNotes: closingNotes.trim() || undefined,
        varianceReason: varianceReason.trim() || undefined,
        supervisorPin: supervisorPin.trim() || undefined,
      });

      if (!res.success) {
        if (res.requiresSupervisor) {
          setRequiresSupervisor(true);
        }
        setErrorMsg(res.error || 'Failed to close shift');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const denomFields: Array<{ key: keyof DenominationBreakdown; label: string; value: number }> = [
    { key: 'notes1000', label: '৳ 1,000 Note', value: 1000 },
    { key: 'notes500', label: '৳ 500 Note', value: 500 },
    { key: 'notes200', label: '৳ 200 Note', value: 200 },
    { key: 'notes100', label: '৳ 100 Note', value: 100 },
    { key: 'notes50', label: '৳ 50 Note', value: 50 },
    { key: 'notes20', label: '৳ 20 Note', value: 20 },
    { key: 'notes10', label: '৳ 10 Note', value: 10 },
    { key: 'coins5', label: '৳ 5 Coin/Note', value: 5 },
    { key: 'coins2', label: '৳ 2 Coin/Note', value: 2 },
    { key: 'coins1', label: '৳ 1 Coin', value: 1 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center text-red-700 font-bold">
              <LogOut className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Close Shift & Reconcile Cash</h2>
              <p className="text-xs text-slate-500">
                {shiftData.counterName} • {shiftData.branchName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Denominations Counter */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Closing Physical Cash Count
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {denomFields.map((d) => (
                <div key={d.key} className="bg-slate-50 p-2 rounded-lg border border-slate-200 text-center">
                  <span className="text-[11px] font-bold text-slate-600 block">{d.label}</span>
                  <input
                    type="number"
                    min="0"
                    value={denominations[d.key] || ''}
                    placeholder="0"
                    onChange={(e) => handleDenomChange(d.key, e.target.value)}
                    className="w-full mt-1 text-center py-1 bg-white border border-slate-300 rounded font-bold text-sm focus:ring-1 focus:ring-amber-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    = ৳ {((denominations[d.key] || 0) * d.value).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Expected vs Counted Comparison Card */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-slate-100 rounded-xl text-center">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Expected Cash</span>
              <span className="text-sm font-black text-slate-900 font-mono">
                ৳ {expectedBDT.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Counted Cash</span>
              <span className="text-sm font-black text-blue-950 font-mono">
                ৳ {countedBDT.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Variance</span>
              <span
                className={`text-sm font-black font-mono ${
                  varianceBDT === 0
                    ? 'text-emerald-700'
                    : varianceBDT > 0
                    ? 'text-amber-700'
                    : 'text-red-700'
                }`}
              >
                {varianceBDT > 0 ? `+৳ ${varianceBDT.toLocaleString()}` : `৳ ${varianceBDT.toLocaleString()}`}
              </span>
            </div>
          </div>

          {/* Mandatory Variance Reason */}
          {hasVariance && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Mandatory Variance Explanation (Variance: ৳ {varianceBDT.toLocaleString()})
              </div>
              <textarea
                required
                rows={2}
                placeholder="Explain the reason for discrepancy (e.g. coin shortage, change rounding, uncollected drop)"
                value={varianceReason}
                onChange={(e) => setVarianceReason(e.target.value)}
                className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>
          )}

          {/* Supervisor PIN Authorization if High Variance */}
          {(isHighVariance || requiresSupervisor) && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-red-900">
                <ShieldCheck className="w-4 h-4 text-red-600" />
                Supervisor Sign-Off Required (|Variance| &gt; ৳500)
              </div>
              <input
                type="password"
                maxLength={6}
                placeholder="Supervisor 4-digit PIN"
                value={supervisorPin}
                onChange={(e) => setSupervisorPin(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-red-300 rounded-lg text-sm text-center font-mono tracking-widest focus:ring-2 focus:ring-red-500 focus:outline-none"
                required
              />
            </div>
          )}

          {/* Closing Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              General Handover / Closing Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Transferred cash to branch safe / Next shift by Rahat"
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-950 focus:outline-none"
            />
          </div>

          {/* Action Button */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || (hasVariance && varianceReason.trim().length < 5)}
              className="flex-2 py-3 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-300" />
              {loading ? 'Closing Shift...' : 'Confirm Closing & Print EOD Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
