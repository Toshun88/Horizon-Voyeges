'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Bot,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  ArrowLeft,
  DollarSign,
  TrendingUp,
  RefreshCw,
  ThumbsDown,
  Layers,
} from 'lucide-react';

export default function AdminAIPlannerPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [cleanupStatus, setCleanupStatus] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ai-planner');
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const runCleanup = async () => {
    setCleanupStatus('Running data retention cleanup...');
    try {
      const res = await fetch('/api/admin/ai-planner/cleanup', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setCleanupStatus(
          `Cleanup completed! Purged ${json.deletedAnonTripsCount} anonymous trips and ${json.deletedAnonConversationsCount} stale sessions.`
        );
        fetchData();
      } else {
        setCleanupStatus(`Cleanup failed: ${json.error}`);
      }
    } catch (err: any) {
      setCleanupStatus(`Error: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-brand-navy"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Main Admin Center</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              title="Refresh Metrics"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Page Header */}
        <div className="bg-gradient-to-r from-[#0B2545] to-[#134074] rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-brand-orange">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Operations & Cloud Governance</span>
            </div>
            <h1 className="text-2xl font-black">AI Travel Planner Command Center</h1>
            <p className="text-xs sm:text-sm text-slate-200">
              Grounded itinerary engines, rate limit monitoring, prompt safety, and cloud budget guardrails.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase ${
                data?.config?.enabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {data?.config?.enabled ? 'AI Engine Active' : 'Kill Switch Triggered'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="h-48 bg-white rounded-2xl flex items-center justify-center animate-pulse">
            <span className="text-sm font-semibold text-slate-500">Loading AI metrics...</span>
          </div>
        ) : (
          <>
            {/* KPI Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Active Provider</span>
                  <Bot className="w-4 h-4 text-brand-teal" />
                </div>
                <div className="text-xl font-black text-brand-navy capitalize">{data?.config?.provider || 'mock'}</div>
                <div className="text-[11px] text-slate-500 mt-1">Prompt: {data?.config?.promptVersion}</div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Total Trips Formed</span>
                  <Layers className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-xl font-black text-brand-navy">{data?.stats?.totalTripsCreated || 0}</div>
                <div className="text-[11px] text-emerald-600 font-semibold mt-1">Grounded from live inventory</div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Token Usage</span>
                  <Activity className="w-4 h-4 text-brand-orange" />
                </div>
                <div className="text-xl font-black text-brand-navy">{data?.stats?.totalTokensUsed?.toLocaleString() || 0}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Daily Cap: {data?.config?.dailyLimitUser?.toLocaleString()} user / {data?.config?.dailyLimitAnon?.toLocaleString()} anon
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Est. Monthly Cost</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl font-black text-brand-navy">৳{data?.stats?.totalCostBDT || 0} BDT</div>
                <div className="text-[11px] text-slate-500 mt-1">Cap: ৳{data?.config?.monthlyBudgetBDT?.toLocaleString()} BDT</div>
              </div>
            </div>

            {/* Retention Cleanup Action */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-brand-navy">Data Privacy & Retention Job</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Purges anonymous un-saved trip plans older than 24 hours and revokes expired share tokens.
                </p>
                {cleanupStatus && (
                  <p className="text-xs font-semibold text-emerald-600 mt-2 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 inline-block">
                    {cleanupStatus}
                  </p>
                )}
              </div>
              <button
                onClick={runCleanup}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Execute Retention Clean</span>
              </button>
            </div>

            {/* Low-Rated / Flagged Itineraries Review */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-brand-navy">User Feedback & Itinerary Quality</h3>
                  <p className="text-xs text-slate-500">
                    Review unhelpful ratings to detect data gaps or unrealistic supplier pricing.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  Total Reviews: {data?.stats?.totalFeedback || 0}
                </span>
              </div>

              {(!data?.lowFeedback || data.lowFeedback.length === 0) ? (
                <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  <span>No negative feedback reported. All itineraries meet quality thresholds.</span>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.lowFeedback.map((fb: any) => (
                    <div key={fb.id} className="py-3 flex items-start gap-3">
                      <ThumbsDown className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div className="space-y-0.5 text-xs">
                        <span className="font-bold text-slate-800">{fb.reason || 'General improvement suggested'}</span>
                        <p className="text-slate-500 text-[11px]">Reported: {new Date(fb.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
