'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Send,
  Plus,
  ShieldCheck,
  Moon,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Users,
} from 'lucide-react';

interface Campaign {
  id: string;
  title: string;
  channel: string;
  status: string;
  sentCount: number;
  deliveredCount: number;
  quietHoursEnforced: boolean;
  createdAt: string;
  sentAt: string | null;
  template?: {
    name: string;
    bodyEn: string;
  };
}

export default function CampaignsClient() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  // New Campaign Form
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [channel, setChannel] = useState('WHATSAPP');
  const [templateId, setTemplateId] = useState('');
  const [quietHours, setQuietHours] = useState(true);

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/campaigns');
      const data = await res.json();
      if (data.success) {
        setCampaigns(data.campaigns);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
    fetch('/api/crm/templates')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setTemplates(d.templates);
      });
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const res = await fetch('/api/crm/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          channel,
          templateId: templateId || undefined,
          quietHoursEnforced: quietHours,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        setTitle('');
        fetchCampaigns();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDispatch = async (id: string) => {
    if (!confirm('Broadcast this campaign to all verified opted-in customers?')) return;

    setDispatchingId(id);
    try {
      const res = await fetch(`/api/crm/campaigns/${id}/dispatch`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchCampaigns();
      } else {
        alert(data.error || 'Failed to dispatch');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setDispatchingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <Send className="w-5 h-5 text-orange" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Consent-Gated Broadcast Campaigns</h1>
            <p className="text-xs text-slate-300">Strict Rule 3 Consent Check • 1-Click Unsubscribe Tokens • BST Quiet Hours</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowModal(true)}
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3.5 py-1.5 rounded-md flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </button>
          <Link
            href="/admin"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Admin Panel
          </Link>
        </div>
      </header>

      <div className="flex-1 p-6 space-y-4 max-w-7xl mx-auto w-full">
        {/* Compliance Banner */}
        <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0" />
          <div>
            <p className="font-bold">Non-Negotiable Marketing Compliance Active:</p>
            <p className="text-slate-600">
              Only customers with explicit recorded consent receive promotional broadcasts. Every outgoing message is automatically appended with a cryptographic 1-click unsubscribe token. Quiet hours are enforced between 21:00 and 09:00 Bangladesh Standard Time.
            </p>
          </div>
        </div>

        {/* Campaigns Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="p-3.5">Campaign Name</th>
                  <th className="p-3.5">Channel</th>
                  <th className="p-3.5">Template</th>
                  <th className="p-3.5">Quiet Hours</th>
                  <th className="p-3.5">Sent Count</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">Loading campaigns...</td>
                  </tr>
                ) : campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">No campaigns created yet.</td>
                  </tr>
                ) : (
                  campaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-900">{c.title}</td>
                      <td className="p-3.5 font-semibold text-navy">{c.channel}</td>
                      <td className="p-3.5 text-slate-600">{c.template?.name || 'Custom'}</td>
                      <td className="p-3.5">
                        {c.quietHoursEnforced ? (
                          <span className="text-teal font-semibold flex items-center gap-1">
                            <Moon className="w-3.5 h-3.5" /> Enforced
                          </span>
                        ) : (
                          <span className="text-slate-400">Disabled</span>
                        )}
                      </td>
                      <td className="p-3.5 font-bold text-slate-800">{c.sentCount}</td>
                      <td className="p-3.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          c.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {c.status !== 'COMPLETED' && (
                          <button
                            onClick={() => handleDispatch(c.id)}
                            disabled={dispatchingId === c.id}
                            className="text-xs bg-navy hover:bg-navy-light text-white font-bold px-3 py-1 rounded transition disabled:opacity-50"
                          >
                            {dispatchingId === c.id ? 'Sending...' : 'Dispatch'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* New Campaign Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-base text-navy">Create Broadcast Campaign</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 font-bold text-lg">×</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Campaign Title <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Eid-ul-Fitr Holiday Special 2026"
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-md"
                  >
                    <option value="WHATSAPP">WhatsApp Business</option>
                    <option value="SMS">SMS Gateway</option>
                    <option value="EMAIL">Email Broadcast</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Message Template</label>
                  <select
                    value={templateId}
                    onChange={(e) => setTemplateId(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-md"
                  >
                    <option value="">Select template...</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="qh"
                  checked={quietHours}
                  onChange={(e) => setQuietHours(e.target.checked)}
                  className="rounded text-teal"
                />
                <label htmlFor="qh" className="text-slate-700 font-medium">
                  Enforce Bangladesh Quiet Hours (Block 21:00 to 09:00 BST)
                </label>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-navy text-white font-bold"
                >
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
