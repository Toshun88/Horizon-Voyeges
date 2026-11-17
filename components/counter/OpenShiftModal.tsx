'use client';

import React, { useState } from 'react';
import { DollarSign, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import { DenominationBreakdown, calculateDenominationTotalPaisa } from '@/lib/counter/denominationTypes';

interface OpenShiftModalProps {
  isOpen: boolean;
  counters: Array<{ id: string; code: string; name: string }>;
  onOpenShift: (params: {
    counterId: string;
    denominations: Partial<DenominationBreakdown>;
    supervisorPin?: string;
  }) => Promise<{ success: boolean; error?: string; requiresSupervisor?: boolean }>;
}

export function OpenShiftModal({ isOpen, counters, onOpenShift }: OpenShiftModalProps) {
  const [selectedCounterId, setSelectedCounterId] = useState(counters[0]?.id || '');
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
  const [supervisorPin, setSupervisorPin] = useState('');
  const [requiresSupervisor, setRequiresSupervisor] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleDenomChange = (key: keyof DenominationBreakdown, valStr: string) => {
    const val = Math.max(0, parseInt(valStr, 10) || 0);
    setDenominations((prev) => ({ ...prev, [key]: val }));
  };

  const totalPaisa = calculateDenominationTotalPaisa(denominations);
  const totalBDT = totalPaisa / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCounterId) {
      setErrorMsg('Please select a counter terminal.');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await onOpenShift({
        counterId: selectedCounterId,
        denominations,
        supervisorPin: supervisorPin.trim() || undefined,
      });

      if (!res.success) {
        if (res.requiresSupervisor) {
          setRequiresSupervisor(true);
        }
        setErrorMsg(res.error || 'Failed to open shift');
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
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Open Counter Shift</h2>
              <p className="text-xs text-slate-500">Count physical opening cash float in drawer</p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Counter Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Counter Terminal</label>
            <select
              value={selectedCounterId}
              onChange={(e) => setSelectedCounterId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              required
            >
              <option value="">-- Choose Assigned Counter --</option>
              {counters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Denominations Grid */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Physical Cash Float Breakdown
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

          {/* Total Opening Cash Display */}
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex justify-between items-center">
            <span className="text-xs font-semibold text-amber-900 uppercase">Total Opening Float:</span>
            <span className="text-xl font-black text-amber-950 font-mono">৳ {totalBDT.toLocaleString()}</span>
          </div>

          {/* Supervisor PIN input if required */}
          {requiresSupervisor && (
            <div className="p-3 bg-red-50 rounded-xl border border-red-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-red-900">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                Supervisor Approval PIN Required
              </div>
              <p className="text-[11px] text-red-700">
                Opening float differs from previous shift closing count. A supervisor must enter their 4-digit PIN to authorize.
              </p>
              <input
                type="password"
                maxLength={6}
                placeholder="Supervisor 4-digit PIN"
                value={supervisorPin}
                onChange={(e) => setSupervisorPin(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-red-300 rounded-lg text-sm text-center font-mono tracking-widest focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
          )}

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || !selectedCounterId}
              className="w-full py-3 bg-blue-950 hover:bg-blue-900 text-white rounded-xl font-bold text-sm shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5 text-amber-400" />
              {loading ? 'Opening Shift...' : 'Confirm Float & Open Shift'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
