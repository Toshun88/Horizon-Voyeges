'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Ticket,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  CheckCircle2,
  User,
  Plus,
  RefreshCw,
  ExternalLink,
  GitMerge,
  GitFork,
  MessageSquare,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { evaluateSlaStatus } from '@/lib/crm/slaEngine';

interface SupportTicketItem {
  id: string;
  ticketNumber: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  description: string | null;
  assignedStaffName: string | null;
  assignedStaffId: string | null;
  firstResponseDueAt: string | null;
  resolutionDueAt: string | null;
  isFirstResponseBreached: boolean;
  isResolutionBreached: boolean;
  resolutionNotes: string | null;
  createdAt: string;
  customer?: {
    id: string;
    name: string;
    primaryPhone: string | null;
    primaryEmail: string | null;
    isVip: boolean;
  };
  booking?: {
    id: string;
    bookingReference: string;
    bookingType: string;
    status: string;
  };
}

export default function SupportTicketsClient() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [breachOnly, setBreachOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Selected Ticket & Drawer
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Status update form
  const [targetStatus, setTargetStatus] = useState('');
  const [targetPriority, setTargetPriority] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [newNote, setNewNote] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [targetMergeTicketId, setTargetMergeTicketId] = useState('');

  // New ticket form
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState('BOOKING_CHANGE');
  const [newPriority, setNewPriority] = useState('MEDIUM');
  const [newDescription, setNewDescription] = useState('');
  const [newBookingRef, setNewBookingRef] = useState('');

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (statusFilter !== 'ALL') p.set('status', statusFilter);
      if (priorityFilter !== 'ALL') p.set('priority', priorityFilter);
      if (categoryFilter !== 'ALL') p.set('category', categoryFilter);
      if (breachOnly) p.set('isBreached', 'true');
      if (search.trim()) p.set('search', search.trim());

      const res = await fetch(`/api/crm/tickets?${p.toString()}`);
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter, priorityFilter, categoryFilter, breachOnly]);

  const loadTicketDetails = async (id: string) => {
    setLoadingDetails(true);
    try {
      const res = await fetch(`/api/crm/tickets/${id}`);
      const data = await res.json();
      if (data.success) {
        setSelectedTicket(data.ticket);
        setTargetStatus(data.ticket.status);
        setTargetPriority(data.ticket.priority);
        setResolutionNotes(data.ticket.resolutionNotes || '');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleUpdateTicket = async () => {
    if (!selectedTicket) return;
    if (targetStatus === 'RESOLVED' && !resolutionNotes.trim()) {
      alert('Resolution notes are mandatory when marking ticket as RESOLVED.');
      return;
    }

    setUpdating(true);
    try {
      const res = await fetch(`/api/crm/tickets/${selectedTicket.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: targetStatus,
          priority: targetPriority,
          resolutionNotes: resolutionNotes.trim(),
          noteContent: newNote.trim() || undefined,
          actorName: 'Desk Agent',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedTicket(data.ticket);
        setNewNote('');
        fetchTickets();
      } else {
        alert(data.error || 'Failed to update ticket');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim()) return;

    try {
      const res = await fetch('/api/crm/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: newSubject.trim(),
          category: newCategory,
          priority: newPriority,
          description: newDescription.trim(),
          bookingId: newBookingRef.trim() || undefined,
          createdBy: 'Support Staff',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        setNewSubject('');
        setNewDescription('');
        setNewBookingRef('');
        fetchTickets();
      } else {
        alert(data.error || 'Error creating ticket');
      }
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleMergeTicket = async () => {
    if (!selectedTicket || !targetMergeTicketId.trim()) return;
    try {
      const res = await fetch(`/api/crm/tickets/${selectedTicket.id}/merge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetTicketId: targetMergeTicketId.trim(),
          actorName: 'Supervisor',
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setShowMergeModal(false);
        setSelectedTicket(null);
        fetchTickets();
      } else {
        alert(data.error || 'Failed to merge');
      }
    } catch (e: any) {
      alert(e.message);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'URGENT':
        return <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">URGENT</span>;
      case 'HIGH':
        return <span className="bg-orange/20 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full">HIGH</span>;
      case 'MEDIUM':
        return <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full">MEDIUM</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">LOW</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <Ticket className="w-5 h-5 text-orange" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Support Cases & SLA Management</h1>
            <p className="text-xs text-slate-300">Dhaka Standard Hours (09:00 - 21:00 BST) • Escalation Alerts • Dual-Language</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3.5 py-1.5 rounded-md flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> New Ticket
          </button>
          <Link
            href="/admin/support/inbox"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Omnichannel Inbox
          </Link>
          <Link
            href="/admin"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Admin Panel
          </Link>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="flex-1 p-6 space-y-4 max-w-7xl mx-auto w-full">
        {/* Filter Controls Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Search */}
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchTickets()}
                placeholder="Search ticket #, subject, customer..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-teal"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-1.5 border border-slate-200 rounded-md text-xs bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="OPEN">Open</option>
              <option value="WAITING_ON_CUSTOMER">Waiting Customer</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="p-1.5 border border-slate-200 rounded-md text-xs bg-white"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="p-1.5 border border-slate-200 rounded-md text-xs bg-white"
            >
              <option value="ALL">All Categories</option>
              <option value="BOOKING_CHANGE">Booking Change</option>
              <option value="CANCELLATION_REFUND">Cancellation & Refund</option>
              <option value="PAYMENT_PROBLEM">Payment Problem</option>
              <option value="TICKET_ISSUE">Ticket Issue</option>
              <option value="SCHEDULE_CHANGE_DISRUPTION">Disruption</option>
              <option value="VISA_QUERY">Visa Query</option>
              <option value="COMPLAINT">Complaint</option>
            </select>

            {/* Breach Toggle */}
            <button
              type="button"
              onClick={() => setBreachOnly(!breachOnly)}
              className={`px-3 py-1.5 rounded-md font-semibold text-xs flex items-center gap-1.5 transition ${
                breachOnly ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" /> SLA Breached Only
            </button>
          </div>

          <button
            onClick={fetchTickets}
            className="p-2 text-slate-400 hover:text-slate-600 rounded"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Tickets Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="p-3.5">Ticket #</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Resolution SLA</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">Loading support cases...</td>
                  </tr>
                ) : tickets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">No support tickets match criteria.</td>
                  </tr>
                ) : (
                  tickets.map((t) => {
                    const sla = evaluateSlaStatus(t.resolutionDueAt ? new Date(t.resolutionDueAt) : null, null);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 font-mono font-bold text-navy">{t.ticketNumber}</td>
                        <td className="p-3.5 text-slate-600">{t.category}</td>
                        <td className="p-3.5">
                          <p className="font-semibold text-slate-900 line-clamp-1">{t.subject}</p>
                          {t.booking && (
                            <span className="text-[10px] text-teal font-semibold">PNR: {t.booking.bookingReference}</span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <span className="font-medium text-slate-800">{t.customer?.name || 'Guest'}</span>
                          {t.customer?.isVip && (
                            <span className="ml-1 text-[9px] font-extrabold bg-rose-100 text-rose-800 px-1 rounded">VIP</span>
                          )}
                        </td>
                        <td className="p-3.5">{getPriorityBadge(t.priority)}</td>
                        <td className="p-3.5">
                          <span className="font-semibold px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-800">
                            {t.status}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {t.status === 'RESOLVED' || t.status === 'CLOSED' ? (
                            <span className="text-emerald-600 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Met
                            </span>
                          ) : sla.isBreached ? (
                            <span className="text-rose-600 font-bold flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded">
                              <AlertTriangle className="w-3.5 h-3.5" /> Breached (+{sla.minutesRemainingOrOverdue}m)
                            </span>
                          ) : sla.status === 'DUE_SOON' ? (
                            <span className="text-amber-700 font-bold flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded">
                              <Clock className="w-3.5 h-3.5" /> Due in {sla.minutesRemainingOrOverdue}m
                            </span>
                          ) : (
                            <span className="text-slate-600 font-medium flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" /> {sla.minutesRemainingOrOverdue}m left
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => loadTicketDetails(t.id)}
                            className="text-xs bg-navy text-white hover:bg-navy-light font-bold px-2.5 py-1 rounded transition"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detail & Action Drawer */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex justify-end z-50">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-navy">{selectedTicket.ticketNumber}</span>
                  {getPriorityBadge(selectedTicket.priority)}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">{selectedTicket.subject}</h3>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xl px-2"
              >
                ×
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-5 space-y-5 flex-1">
              {/* Status & Priority Controls */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Ticket Lifecycle Controls</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
                    <select
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-200 rounded-md bg-white font-semibold"
                    >
                      <option value="NEW">NEW</option>
                      <option value="OPEN">OPEN</option>
                      <option value="WAITING_ON_CUSTOMER">WAITING ON CUSTOMER</option>
                      <option value="WAITING_ON_SUPPLIER">WAITING ON SUPPLIER</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Priority</label>
                    <select
                      value={targetPriority}
                      onChange={(e) => setTargetPriority(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-200 rounded-md bg-white font-semibold"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="URGENT">URGENT</option>
                    </select>
                  </div>
                </div>

                {targetStatus === 'RESOLVED' && (
                  <div>
                    <label className="block text-[11px] font-bold text-rose-700 mb-1">
                      Resolution Notes (Mandatory for Resolution) <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Detail the steps taken, official refund amount, or rebooking PNR..."
                      className="w-full p-2 text-xs border border-rose-300 rounded-md focus:outline-none focus:ring-1 focus:ring-rose-500"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMergeModal(true)}
                      className="text-[11px] font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 px-2.5 py-1 rounded flex items-center gap-1"
                    >
                      <GitMerge className="w-3.5 h-3.5" /> Merge Duplicate
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleUpdateTicket}
                    disabled={updating}
                    className="px-4 py-1.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-md transition disabled:opacity-50"
                  >
                    {updating ? 'Saving...' : 'Save Updates'}
                  </button>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Description</h4>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap leading-relaxed">
                  {selectedTicket.description || 'No description provided.'}
                </p>
              </div>

              {/* Add Internal Note */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Add Team Note</h4>
                <textarea
                  rows={2}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record internal escalation note, supplier call, or note..."
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal"
                />
                <button
                  type="button"
                  onClick={handleUpdateTicket}
                  disabled={!newNote.trim() || updating}
                  className="text-xs bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-1.5 rounded transition disabled:opacity-50"
                >
                  Post Note
                </button>
              </div>

              {/* Timeline Events */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Audit History</h4>
                <div className="space-y-2 border-l-2 border-slate-200 pl-4 ml-2">
                  {selectedTicket.events?.map((ev: any) => (
                    <div key={ev.id} className="text-xs space-y-0.5">
                      <div className="font-semibold text-slate-800">
                        {ev.actorName}: {ev.eventType}
                      </div>
                      {ev.notes && <p className="text-[11px] text-slate-600">{ev.notes}</p>}
                      <span className="text-[10px] text-slate-400 block">{new Date(ev.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-navy">Open New Support Ticket</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 font-bold">×</button>
            </div>
            <form onSubmit={handleCreateTicket} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-md"
                >
                  <option value="BOOKING_CHANGE">Booking Change</option>
                  <option value="CANCELLATION_REFUND">Cancellation & Refund</option>
                  <option value="PAYMENT_PROBLEM">Payment Problem</option>
                  <option value="TICKET_ISSUE">Ticket Issue</option>
                  <option value="SCHEDULE_CHANGE_DISRUPTION">Disruption</option>
                  <option value="VISA_QUERY">Visa Query</option>
                  <option value="COMPLAINT">Complaint</option>
                  <option value="CORPORATE_ENQUIRY">Corporate Enquiry</option>
                  <option value="GENERAL">General</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-md"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Booking Reference (Optional)</label>
                  <input
                    type="text"
                    value={newBookingRef}
                    onChange={(e) => setNewBookingRef(e.target.value)}
                    placeholder="e.g. HV-CXB-99"
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Subject <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Summary of issue..."
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Detailed context or customer request notes..."
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-navy text-white font-bold"
                >
                  Create Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Merge Modal */}
      {showMergeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="font-bold text-slate-900">Merge Duplicate Ticket</h3>
            <p className="text-slate-500">
              Enter the target Ticket Number to merge this duplicate case into. This ticket will be marked CLOSED.
            </p>
            <input
              type="text"
              placeholder="e.g. TCK-2026-0001"
              value={targetMergeTicketId}
              onChange={(e) => setTargetMergeTicketId(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-md"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMergeModal(false)}
                className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleMergeTicket}
                className="px-4 py-1.5 rounded bg-rose-600 text-white font-bold"
              >
                Confirm Merge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
