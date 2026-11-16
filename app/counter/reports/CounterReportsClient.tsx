'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  DollarSign,
  Download,
  Calendar,
  RotateCcw,
  Ban,
  Copy,
  ChevronLeft,
  Building2,
  Coins,
  Receipt,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface CounterReportsClientProps {
  initialDate: string;
}

export function CounterReportsClient({ initialDate }: CounterReportsClientProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [reportData, setReportData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'METRICS' | 'SHIFTS' | 'CORPORATE' | 'AUDIT'>('METRICS');

  // Corporate Payment Form
  const [corporateAccounts, setCorporateAccounts] = useState<any[]>([]);
  const [corpPaymentAccountId, setCorpPaymentAccountId] = useState('');
  const [corpPaymentAmount, setCorpPaymentAmount] = useState('');
  const [corpPaymentRef, setCorpPaymentRef] = useState('');
  const [corpPaymentNotes, setCorpPaymentNotes] = useState('');
  const [corpPaymentMsg, setCorpPaymentMsg] = useState('');

  // Audit Events
  const [auditEvents, setAuditEvents] = useState<any[]>([]);

  const fetchDailyReport = async (dateStr: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/counter/reports/daily?date=${dateStr}`);
      const data = await res.json();
      if (data.success) {
        setReportData(data.data);
      }
    } catch (e) {
      console.error('Error fetching daily report:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCorporateAccounts = async () => {
    try {
      const res = await fetch('/api/counter/corporate/accounts');
      const data = await res.json();
      if (data.success) {
        setCorporateAccounts(data.accounts || []);
        if (data.accounts.length > 0 && !corpPaymentAccountId) {
          setCorpPaymentAccountId(data.accounts[0].id);
        }
      }
    } catch (e) {
      console.error('Error fetching corporate accounts:', e);
    }
  };

  const fetchAuditTrail = async () => {
    try {
      const res = await fetch('/api/counter/audit?limit=50');
      const data = await res.json();
      if (data.success) {
        setAuditEvents(data.events || []);
      }
    } catch (e) {
      console.error('Error fetching audit events:', e);
    }
  };

  useEffect(() => {
    fetchDailyReport(selectedDate);
    fetchCorporateAccounts();
    fetchAuditTrail();
  }, [selectedDate]);

  const handleCorporatePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!corpPaymentAccountId || !corpPaymentAmount) return;
    setCorpPaymentMsg('');
    try {
      const res = await fetch('/api/counter/corporate/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: corpPaymentAccountId,
          amountBDT: parseFloat(corpPaymentAmount),
          referenceNumber: corpPaymentRef.trim() || undefined,
          notes: corpPaymentNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCorpPaymentMsg(data.message);
        setCorpPaymentAmount('');
        setCorpPaymentRef('');
        setCorpPaymentNotes('');
        fetchCorporateAccounts();
      } else {
        setCorpPaymentMsg(`Error: ${data.error}`);
      }
    } catch (e: any) {
      setCorpPaymentMsg(`Network Error: ${e.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans select-none">
      {/* Header */}
      <header className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <a
            href="/counter"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Counter POS
          </a>
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              Counter Daily Accounting & Audit Dashboard
            </h1>
            <p className="text-xs text-slate-400">Shift reconciliations, cash audits and financial summaries</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Date Picker */}
          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
            <Calendar className="w-4 h-4 text-amber-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-white font-mono focus:outline-none"
            />
          </div>

          {/* Export to CSV */}
          <a
            href={`/api/counter/reports/daily?date=${selectedDate}&format=csv`}
            download
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition shadow"
          >
            <Download className="w-4 h-4" /> Export CSV
          </a>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-slate-950/70 border-b border-slate-800 px-6 flex gap-2 overflow-x-auto text-xs">
        {[
          { id: 'METRICS', label: 'Daily Sales & Tenders' },
          { id: 'SHIFTS', label: 'Shift Reconciliations' },
          { id: 'CORPORATE', label: 'Corporate Accounts & Credit' },
          { id: 'AUDIT', label: 'Audit Log Trail' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`py-3 px-4 font-bold border-b-2 transition ${
              activeTab === t.id
                ? 'border-amber-400 text-amber-400 bg-slate-900/50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 p-6 overflow-y-auto space-y-6">
        {loading && !reportData ? (
          <div className="text-center py-20 text-slate-500 font-mono">Loading report data...</div>
        ) : (
          <>
            {/* 1. METRICS TAB */}
            {activeTab === 'METRICS' && (
              <div className="space-y-6">
                {/* 4 Key Performance Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-1">Gross Sales (Today)</span>
                    <span className="text-2xl font-black text-white font-mono">
                      ৳ {reportData?.metrics?.grossSalesBDT?.toLocaleString() || '0'}
                    </span>
                    <span className="text-[11px] text-emerald-400 block mt-1">
                      {reportData?.metrics?.completedCount || 0} tickets completed
                    </span>
                  </div>

                  <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-1">Net Sales Revenue</span>
                    <span className="text-2xl font-black text-amber-400 font-mono">
                      ৳ {reportData?.metrics?.netSalesBDT?.toLocaleString() || '0'}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-1">
                      After ৳ {reportData?.metrics?.totalRefundsBDT?.toLocaleString() || '0'} refunds
                    </span>
                  </div>

                  <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-1">Cash In Hand (Total)</span>
                    <span className="text-2xl font-black text-emerald-400 font-mono">
                      ৳ {reportData?.metrics?.totalCashReceivedBDT?.toLocaleString() || '0'}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Non-Cash: ৳ {reportData?.metrics?.totalNonCashBDT?.toLocaleString() || '0'}
                    </span>
                  </div>

                  <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-1">Active Drawer Positions</span>
                    <span className="text-2xl font-black text-blue-400 font-mono">
                      ৳ {reportData?.metrics?.currentCashInDrawersBDT?.toLocaleString() || '0'}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Across {reportData?.metrics?.openShiftsCount || 0} open shift(s)
                    </span>
                  </div>
                </div>

                {/* Vertical & Tender Breakdown Grids */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* By Vertical */}
                  <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 space-y-3">
                    <h3 className="font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-amber-400" /> Sales by Product Category
                    </h3>
                    <div className="space-y-2 text-xs">
                      {Object.entries(reportData?.byProduct || {}).map(([key, val]: any) => (
                        <div key={key} className="flex justify-between items-center p-2 rounded-lg bg-slate-900/60">
                          <span className="font-semibold text-slate-300">{key}</span>
                          <div className="text-right">
                            <span className="font-mono font-bold text-white">
                              ৳ {(val.totalPaisa / 100).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-500 block">({val.count} tickets)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* By Tender Method */}
                  <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 space-y-3">
                    <h3 className="font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                      <Coins className="w-4 h-4 text-emerald-400" /> Sales by Payment Method
                    </h3>
                    <div className="space-y-2 text-xs">
                      {Object.entries(reportData?.byPaymentMethod || {}).map(([key, val]: any) => (
                        <div key={key} className="flex justify-between items-center p-2 rounded-lg bg-slate-900/60">
                          <span className="font-semibold text-slate-300">{key}</span>
                          <div className="text-right">
                            <span className="font-mono font-bold text-emerald-400">
                              ৳ {(val.totalPaisa / 100).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-500 block">({val.count} transactions)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SHIFTS TAB */}
            {activeTab === 'SHIFTS' && (
              <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 space-y-4">
                <h3 className="font-bold text-sm text-white uppercase tracking-wider">
                  Shifts Opened & Closed on {selectedDate}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-700 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Branch & Counter</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Opened At</th>
                        <th className="py-2.5 px-3">Closed At</th>
                        <th className="py-2.5 px-3 text-right">Opening Float</th>
                        <th className="py-2.5 px-3 text-right">Expected Cash</th>
                        <th className="py-2.5 px-3 text-right">Counted Cash</th>
                        <th className="py-2.5 px-3 text-right">Variance</th>
                        <th className="py-2.5 px-3">Variance Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700 font-mono">
                      {(reportData?.shifts || []).map((sh: any) => (
                        <tr key={sh.id} className="hover:bg-slate-900/40">
                          <td className="py-3 px-3 font-sans font-bold text-white">
                            {sh.branchName} ({sh.counterCode})
                          </td>
                          <td className="py-3 px-3 font-sans">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                sh.status === 'OPEN'
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {sh.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-400">{new Date(sh.openedAt).toLocaleTimeString()}</td>
                          <td className="py-3 px-3 text-slate-400">
                            {sh.closedAt ? new Date(sh.closedAt).toLocaleTimeString() : 'Active'}
                          </td>
                          <td className="py-3 px-3 text-right">৳ {sh.openingCashBDT.toLocaleString()}</td>
                          <td className="py-3 px-3 text-right text-amber-300">
                            ৳ {sh.expectedCashBDT.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-white">
                            {sh.countedCashBDT !== null ? `৳ ${sh.countedCashBDT.toLocaleString()}` : '-'}
                          </td>
                          <td className="py-3 px-3 text-right font-bold">
                            {sh.varianceBDT !== null ? (
                              <span
                                className={
                                  sh.varianceBDT === 0
                                    ? 'text-emerald-400'
                                    : sh.varianceBDT > 0
                                    ? 'text-amber-400'
                                    : 'text-red-400'
                                }
                              >
                                {sh.varianceBDT > 0
                                  ? `+৳ ${sh.varianceBDT.toLocaleString()}`
                                  : `৳ ${sh.varianceBDT.toLocaleString()}`}
                              </span>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="py-3 px-3 font-sans text-slate-400 text-[11px]">
                            {sh.varianceReason || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. CORPORATE ACCOUNTS TAB */}
            {activeTab === 'CORPORATE' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Accounts Table (8 Cols) */}
                <div className="lg:col-span-8 bg-slate-800/80 p-5 rounded-2xl border border-slate-700 space-y-4">
                  <h3 className="font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-400" /> B2B Corporate Credit Accounts
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-900 text-slate-400 border-b border-slate-700 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Company Name</th>
                          <th className="py-2.5 px-3">Contact</th>
                          <th className="py-2.5 px-3 text-right">Credit Limit</th>
                          <th className="py-2.5 px-3 text-right">Used Credit</th>
                          <th className="py-2.5 px-3 text-right">Available</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700 font-mono">
                        {corporateAccounts.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-900/40">
                            <td className="py-3 px-3 font-sans">
                              <span className="font-bold text-white block">{c.companyName}</span>
                              <span className="text-[10px] text-slate-500">{c.accountCode}</span>
                            </td>
                            <td className="py-3 px-3 font-sans text-slate-400">
                              <div>{c.contactPerson}</div>
                              <div className="text-[10px] text-slate-500">{c.contactPhone}</div>
                            </td>
                            <td className="py-3 px-3 text-right text-slate-300">
                              ৳ {c.creditLimitBDT.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right text-amber-400 font-bold">
                              ৳ {c.usedCreditBDT.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right text-emerald-400 font-bold">
                              ৳ {c.availableCreditBDT.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 font-sans">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 text-emerald-400 border border-emerald-800">
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Credit Payment Collection Form (4 Cols) */}
                <div className="lg:col-span-4 bg-slate-800/80 p-5 rounded-2xl border border-slate-700 space-y-4">
                  <h3 className="font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" /> Collect Credit Payment
                  </h3>

                  {corpPaymentMsg && (
                    <div className="p-3 bg-slate-900 border border-slate-700 rounded-lg text-xs text-emerald-400">
                      {corpPaymentMsg}
                    </div>
                  )}

                  <form onSubmit={handleCorporatePaymentSubmit} className="space-y-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Corporate Account:
                      </label>
                      <select
                        value={corpPaymentAccountId}
                        onChange={(e) => setCorpPaymentAccountId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                        required
                      >
                        {corporateAccounts.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.companyName} (Outstanding: ৳{c.usedCreditBDT.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Collected Amount (BDT):
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        placeholder="e.g. 50000"
                        value={corpPaymentAmount}
                        onChange={(e) => setCorpPaymentAmount(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg font-mono text-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Bank Deposit / Voucher #:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. BRAC-CHQ-9912"
                        value={corpPaymentRef}
                        onChange={(e) => setCorpPaymentRef(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg font-mono text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Notes:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Monthly travel settlement"
                        value={corpPaymentNotes}
                        onChange={(e) => setCorpPaymentNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition shadow"
                    >
                      Record Payment Credit
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* 4. AUDIT TAB */}
            {activeTab === 'AUDIT' && (
              <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 space-y-4">
                <h3 className="font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  Counter Security & Activity Audit Log
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-700 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Timestamp</th>
                        <th className="py-2.5 px-3">Action</th>
                        <th className="py-2.5 px-3">Actor</th>
                        <th className="py-2.5 px-3">Entity Type</th>
                        <th className="py-2.5 px-3">Details / Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {auditEvents.map((evt) => (
                        <tr key={evt.id} className="hover:bg-slate-900/40">
                          <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                            {new Date(evt.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                evt.action === 'SALE_VOID'
                                  ? 'bg-red-950 text-red-400 border border-red-800'
                                  : evt.action === 'TICKET_REPRINT'
                                  ? 'bg-blue-950 text-blue-400 border border-blue-800'
                                  : 'bg-amber-950 text-amber-400 border border-amber-800'
                              }`}
                            >
                              {evt.action}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-white">{evt.actor}</td>
                          <td className="py-3 px-3 text-slate-400 uppercase text-[10px]">{evt.entityType}</td>
                          <td className="py-3 px-3 text-slate-300 font-mono text-[11px]">
                            {evt.details?.reason ||
                              evt.details?.bookingReference ||
                              JSON.stringify(evt.details)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
