'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  QrCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Scan,
  UserCheck,
  ArrowLeft,
  Loader2,
} from 'lucide-react';

export default function StaffScanPage() {
  const [code, setCode] = useState('');
  const [staffName, setStaffName] = useState('Kamal Hossain (Gate-1)');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setScanning(true);
    setResult(null);
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/tickets/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim(),
          staffName,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setResult(data);
      } else {
        setErrorMsg(data.error || 'Check-in validation failed');
      }
    } catch (err: any) {
      setErrorMsg('Network error: ' + err.message);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 sm:p-8">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-brand-orange text-white">
              <Scan className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg sm:text-xl">Staff Boarding Scanner</h1>
              <p className="text-xs text-slate-400">Terminal Gate & Boarding Validation</p>
            </div>
          </div>

          <Link
            href="/admin"
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Admin</span>
          </Link>
        </div>

        {/* Staff Identity */}
        <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-brand-teal" />
            <span className="text-slate-400">Logged Gate Officer:</span>
          </div>
          <input
            type="text"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-bold text-xs"
          />
        </div>

        {/* Scan Input Form */}
        <form onSubmit={handleScanSubmit} className="bg-slate-800 rounded-3xl p-6 border border-slate-700 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-300 tracking-wider mb-2">
              Scan QR Code or Enter Verification Code (e.g. HV-XXXXXXXX)
            </label>
            <div className="relative">
              <input
                type="text"
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="HV-XXXXXXXX or TKT-2026-XXXXXX"
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-900 border border-slate-600 text-white font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange uppercase placeholder:text-slate-600"
              />
              <QrCode className="w-5 h-5 text-slate-500 absolute right-4 top-4" />
            </div>
          </div>

          <button
            type="submit"
            disabled={scanning || !code.trim()}
            className="w-full py-4 rounded-2xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-40 text-white font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-900/30"
          >
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Validating Signature...</span>
              </>
            ) : (
              <span>Verify & Check-In Passenger</span>
            )}
          </button>
        </form>

        {/* Error Notification */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs flex items-center gap-3">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Scan Results Display */}
        {result && (
          <div className="space-y-4 animate-in fade-in">
            {result.duplicate ? (
              /* Duplicate Warning Alert */
              <div className="bg-rose-950/80 border-2 border-rose-500 rounded-3xl p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-black text-rose-300 uppercase tracking-wide">
                  Duplicate Boarding Detected!
                </h2>
                <p className="text-xs text-rose-200 leading-relaxed font-semibold">
                  {result.message}
                </p>
                <div className="p-3 bg-slate-900/80 rounded-xl text-left text-xs font-mono space-y-1">
                  <div>Ticket: <strong className="text-white">{result.ticket?.ticketNumber}</strong></div>
                  <div>Service: <span className="text-slate-300">{result.ticket?.productTitle}</span></div>
                  <div>Initial Entry By: <span className="text-amber-400">{result.ticket?.checkedInBy}</span></div>
                </div>
              </div>
            ) : (
              /* Success Check-In Confirmation */
              <div className="bg-emerald-950/80 border-2 border-emerald-500 rounded-3xl p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-black text-emerald-300 uppercase tracking-wide">
                  Boarding Authorized
                </h2>
                <p className="text-xs text-emerald-200">
                  {result.message}
                </p>

                <div className="p-4 bg-slate-900/90 rounded-2xl text-left text-xs space-y-2 border border-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ticket Number:</span>
                    <strong className="text-white font-mono">{result.ticket?.ticketNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Service:</span>
                    <strong className="text-brand-orange">{result.ticket?.productTitle}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Gate Agent:</span>
                    <span className="text-slate-300">{result.ticket?.checkedInBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Timestamp:</span>
                    <span className="text-slate-300 font-mono">
                      {new Date(result.ticket?.checkedInAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
