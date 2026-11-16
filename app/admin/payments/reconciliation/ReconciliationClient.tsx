'use client';

import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Calendar,
  DollarSign,
  Layers,
  ArrowRight,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useTranslation } from '@/lib/translations';

export function ReconciliationClient() {
  const { currency, locale } = useTranslation();
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [records, setRecords] = useState<any[]>([]);
  const [latestReports, setLatestReports] = useState<any[] | null>(null);
  const [message, setMessage] = useState('');

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/payments/reconciliation?date=${date}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
      }
    } catch (e: any) {
      console.error('Fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [date]);

  const handleRunReconciliation = async () => {
    setRunning(true);
    setMessage('');
    try {
      const res = await fetch('/api/admin/payments/reconciliation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date }),
      });
      const data = await res.json();
      if (data.success) {
        setLatestReports(data.reports);
        setMessage(`Reconciliation completed for ${date}. All balances synchronized.`);
        fetchRecords();
      } else {
        setMessage(`Reconciliation error: ${data.error}`);
      }
    } catch (e: any) {
      setMessage(`Network error: ${e.message}`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
            <span>Gateway & Ledger Reconciliation</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare local ledger records against SSLCommerz, MFS gateways, and Counter cash drawers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            onClick={handleRunReconciliation}
            disabled={running}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>{running ? 'Reconciling...' : 'Run Reconciliation'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Reports Summary for current date if just executed */}
      {latestReports && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Execution Summary for {date}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {latestReports.map((rep) => (
              <div
                key={rep.gateway}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{rep.gateway}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      rep.status === 'MATCHED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {rep.status}
                  </span>
                </div>
                <div className="text-lg font-black text-slate-900">
                  {formatPrice(rep.totalAmountBDT, currency, locale)}
                </div>
                <div className="text-[11px] text-slate-400">
                  Transactions: <strong>{rep.totalTransactions}</strong> &bull; Mismatches: <strong>{rep.mismatches?.length || 0}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historical Reconciliation Records */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 text-sm">Historical Reconciliation Audit Trail</h2>

        {records.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No reconciliation runs found. Click &quot;Run Reconciliation&quot; to generate an audit snapshot.
          </div>
        ) : (
          <div className="responsive-table-container overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Gateway</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Transactions</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Reconciled Volume</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Executed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 font-medium text-slate-900">{r.reconciliationDate}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold">{r.gatewayName}</td>
                    <td className="py-2.5 px-3 text-right">{r.totalLocalTx}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {formatPrice(r.totalAmountPaisa / 100, currency, locale)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.status === 'MATCHED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-400 text-[11px]">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
