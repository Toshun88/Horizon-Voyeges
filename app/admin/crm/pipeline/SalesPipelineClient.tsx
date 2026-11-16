'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Kanban,
  Plus,
  Search,
  Filter,
  DollarSign,
  User,
  Calendar,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

interface Lead {
  id: string;
  leadNumber: string;
  title: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  destination: string | null;
  paxCount: number;
  budgetBdt: number | null;
  stage: string;
  source: string;
  createdAt: string;
  winLossReason: string | null;
  quotes: any[];
  tasks: any[];
}

const STAGES = [
  { id: 'NEW', name: 'New Inquiries', color: 'border-slate-400 bg-slate-50' },
  { id: 'CONTACTED', name: 'Contacted', color: 'border-sky-400 bg-sky-50/40' },
  { id: 'QUOTE_SENT', name: 'Quote Sent', color: 'border-amber-400 bg-amber-50/40' },
  { id: 'NEGOTIATION', name: 'Negotiation', color: 'border-purple-400 bg-purple-50/40' },
  { id: 'WON', name: 'Won Deals', color: 'border-emerald-400 bg-emerald-50/40' },
  { id: 'LOST', name: 'Lost / Closed', color: 'border-rose-400 bg-rose-50/40' },
];

export default function SalesPipelineClient() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  // New Lead Modal
  const [showCreateLead, setShowCreateLead] = useState(false);
  const [leadTitle, setLeadTitle] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [destination, setDestination] = useState('');
  const [paxCount, setPaxCount] = useState(2);
  const [budgetBdt, setBudgetBdt] = useState<number | ''>('');
  const [source, setSource] = useState('PACKAGE_INQUIRY');

  // Stage change modal for WON/LOST
  const [closingLead, setClosingLead] = useState<{ id: string; targetStage: string } | null>(null);
  const [closeReason, setCloseReason] = useState('');

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/leads');
      const data = await res.json();
      if (data.success) {
        setLeads(data.leads);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleStageChange = async (leadId: string, newStage: string) => {
    if (newStage === 'WON' || newStage === 'LOST') {
      setClosingLead({ id: leadId, targetStage: newStage });
      setCloseReason('');
      return;
    }

    try {
      const res = await fetch(`/api/crm/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: newStage }),
      });
      const data = await res.json();
      if (data.success) {
        fetchLeads();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleConfirmClose = async () => {
    if (!closingLead || !closeReason.trim()) {
      alert('Please provide a reason for closing this opportunity.');
      return;
    }

    try {
      const res = await fetch(`/api/crm/leads/${closingLead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: closingLead.targetStage,
          winLossReason: closeReason.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setClosingLead(null);
        setCloseReason('');
        fetchLeads();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;

    try {
      const res = await fetch('/api/crm/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: leadTitle.trim() || `${destination} Travel for ${contactName}`,
          contactName: contactName.trim(),
          contactPhone: contactPhone.trim(),
          destination: destination.trim(),
          paxCount,
          budgetBdt: budgetBdt !== '' ? Number(budgetBdt) : undefined,
          source,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateLead(false);
        setLeadTitle('');
        setContactName('');
        setContactPhone('');
        setDestination('');
        setBudgetBdt('');
        fetchLeads();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <TrendingUp className="w-5 h-5 text-orange" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Sales CRM & Opportunity Pipeline</h1>
            <p className="text-xs text-slate-300">Custom Tours • Corporate Retreats • Umrah • Group Travel</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateLead(true)}
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3.5 py-1.5 rounded-md flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> New Opportunity
          </button>
          <Link
            href="/admin/crm/quotes"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Quote Builder
          </Link>
          <Link
            href="/admin"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Admin Panel
          </Link>
        </div>
      </header>

      {/* Pipeline Kanban Board */}
      <div className="flex-1 p-6 overflow-x-auto">
        <div className="flex items-start gap-4 min-w-[1200px]">
          {STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.stage === stage.id);
            const totalStageValue = stageLeads.reduce((acc, curr) => acc + (curr.budgetBdt || 0), 0);

            return (
              <div
                key={stage.id}
                className="w-72 bg-slate-100/70 rounded-xl border border-slate-200 flex flex-col max-h-[calc(100vh-140px)]"
              >
                {/* Column Header */}
                <div className={`p-3 border-b-2 rounded-t-xl bg-white ${stage.color}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{stage.name}</span>
                    <span className="text-[10px] font-extrabold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full">
                      {stageLeads.length}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-teal mt-0.5">
                    ৳ {totalStageValue.toLocaleString()}
                  </div>
                </div>

                {/* Cards List */}
                <div className="p-2 space-y-2 overflow-y-auto flex-1">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs text-xs space-y-2 hover:shadow-sm transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-slate-400 font-bold">{lead.leadNumber}</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {lead.source}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 line-clamp-1">{lead.title}</h4>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          👤 {lead.contactName} ({lead.paxCount} Pax)
                        </p>
                        {lead.destination && (
                          <p className="text-[11px] text-slate-500">📍 {lead.destination}</p>
                        )}
                      </div>

                      {lead.budgetBdt && (
                        <div className="font-bold text-teal">
                          Budget: ৳ {lead.budgetBdt.toLocaleString()}
                        </div>
                      )}

                      {lead.winLossReason && (
                        <p className="text-[10px] text-slate-500 italic bg-slate-50 p-1.5 rounded">
                          "{lead.winLossReason}"
                        </p>
                      )}

                      {/* Stage Selector */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <select
                          value={lead.stage}
                          onChange={(e) => handleStageChange(lead.id, e.target.value)}
                          className="text-[10px] font-semibold p-1 border border-slate-200 rounded bg-slate-50 text-slate-700"
                        >
                          <option value="NEW">Stage: New</option>
                          <option value="CONTACTED">Stage: Contacted</option>
                          <option value="QUOTE_SENT">Stage: Quote Sent</option>
                          <option value="NEGOTIATION">Stage: Negotiation</option>
                          <option value="WON">Stage: Won</option>
                          <option value="LOST">Stage: Lost</option>
                        </select>

                        <Link
                          href={`/admin/crm/quotes?leadId=${lead.id}`}
                          className="text-[10px] font-bold text-navy hover:text-teal"
                        >
                          + Quote
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Lead Modal */}
      {showCreateLead && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-base text-navy">New Travel Opportunity</h3>
              <button onClick={() => setShowCreateLead(false)} className="text-slate-400 font-bold">×</button>
            </div>
            <form onSubmit={handleCreateLead} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Opportunity Title</label>
                <input
                  type="text"
                  value={leadTitle}
                  onChange={(e) => setLeadTitle(e.target.value)}
                  placeholder="e.g. 15 Pax Coxs Bazar Retreat"
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Name <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+8801..."
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Destination</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Sylhet"
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pax Count</label>
                  <input
                    type="number"
                    min={1}
                    value={paxCount}
                    onChange={(e) => setPaxCount(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Budget (BDT)</label>
                  <input
                    type="number"
                    value={budgetBdt}
                    onChange={(e) => setBudgetBdt(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="৳ 50,000"
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Source</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-md"
                >
                  <option value="PACKAGE_INQUIRY">Website Package Form</option>
                  <option value="CORPORATE_FORM">Corporate B2B Form</option>
                  <option value="UMRAH_INQUIRY">Umrah Package Inquiry</option>
                  <option value="GROUP_BOOKING">Group Transport</option>
                  <option value="WHATSAPP">WhatsApp Desk</option>
                  <option value="PHONE">Phone Hotline</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateLead(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-navy text-white font-bold"
                >
                  Create Opportunity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Win/Loss Reason Modal */}
      {closingLead && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="font-bold text-slate-900">
              Record Reason for {closingLead.targetStage === 'WON' ? 'Won Deal' : 'Lost Opportunity'}
            </h3>
            <p className="text-slate-500">
              Capturing win/loss reasons enables accurate analytics on conversion rates and pricing objections.
            </p>
            <textarea
              rows={3}
              required
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              placeholder="e.g. Competitive pricing accepted / Client chose competitor due to departure schedule..."
              className="w-full p-2 border border-slate-200 rounded-md"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClosingLead(null)}
                className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClose}
                className={`px-4 py-1.5 rounded text-white font-bold ${
                  closingLead.targetStage === 'WON' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
