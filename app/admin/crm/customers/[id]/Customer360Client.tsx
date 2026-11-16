'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  User,
  Phone,
  Mail,
  Shield,
  ShieldAlert,
  CreditCard,
  Ticket,
  Calendar,
  Clock,
  Plus,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Tag,
  ArrowLeft,
  MessageSquare,
  Bus,
  Train,
  Ship,
  Plane,
} from 'lucide-react';

export default function Customer360Client({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'bookings' | 'tickets' | 'conversations' | 'tasks' | 'notes'>('bookings');

  // PII Reveal State
  const [showPiiModal, setShowPiiModal] = useState(false);
  const [piiReason, setPiiReason] = useState('');
  const [unmaskedPii, setUnmaskedPii] = useState<any | null>(null);
  const [revealingPii, setRevealingPii] = useState(false);

  // New Note
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // New Task
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/crm/customers/${customerId}`);
      const data = await res.json();
      if (data.success) {
        setCustomer(data.customer);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [customerId]);

  const handleRevealPii = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!piiReason.trim() || piiReason.trim().length < 5) {
      alert('A valid reason (minimum 5 characters) is required to access sensitive customer PII.');
      return;
    }

    setRevealingPii(true);
    try {
      const res = await fetch(`/api/crm/customers/${customerId}/reveal-pii`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: piiReason.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setUnmaskedPii(data.pii);
        setShowPiiModal(false);
        setPiiReason('');
      } else {
        alert(data.error || 'Failed to authorize access');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setRevealingPii(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    setAddingNote(true);
    try {
      const res = await fetch(`/api/crm/customers/${customerId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newNote.trim(), authorName: 'Desk Officer' }),
      });
      const data = await res.json();
      if (data.success) {
        setNewNote('');
        fetchProfile();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddingNote(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskDueDate) return;

    try {
      const res = await fetch(`/api/crm/customers/${customerId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskTitle.trim(),
          dueDate: taskDueDate,
          priority: taskPriority,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowTaskModal(false);
        setTaskTitle('');
        setTaskDueDate('');
        fetchProfile();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-50 p-10 text-center text-xs text-slate-400">Loading customer dossier...</div>;
  }

  if (!customer) {
    return <div className="min-h-screen bg-slate-50 p-10 text-center text-xs text-rose-500">Customer profile not found.</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <Link href="/admin/support/inbox" className="p-1.5 bg-white/10 hover:bg-white/20 rounded-md transition">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold">{customer.name}</h1>
              {customer.isVip && (
                <span className="bg-rose-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  VIP CLIENT
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300">Customer ID: {customer.id} • Registered Member</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTaskModal(true)}
            className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md font-semibold transition"
          >
            + Follow-Up Task
          </button>
          <Link
            href="/admin/support/inbox"
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3 py-1.5 rounded-md transition"
          >
            Open Inbox
          </Link>
        </div>
      </header>

      {/* Main Dossier Content */}
      <div className="flex-1 max-w-7xl mx-auto w-full p-6 space-y-6">
        {/* Customer Header Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Identity & Masked Details */}
          <div className="md:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact & Government ID</h3>
              {!unmaskedPii ? (
                <button
                  type="button"
                  onClick={() => setShowPiiModal(true)}
                  className="text-[11px] font-bold text-teal hover:underline flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Reveal Full PII (Audited)
                </button>
              ) : (
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" /> Unmasked (Logged)
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Primary Phone</span>
                <span className="font-semibold text-slate-800">
                  {unmaskedPii ? unmaskedPii.primaryPhone : customer.maskedPhone}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Primary Email</span>
                <span className="font-semibold text-slate-800">
                  {unmaskedPii ? unmaskedPii.primaryEmail : customer.maskedEmail}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">National ID (NID)</span>
                <span className="font-mono font-semibold text-slate-800">
                  {unmaskedPii ? unmaskedPii.rawNid : customer.maskedNid}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Passport Number</span>
                <span className="font-mono font-semibold text-slate-800">
                  {unmaskedPii ? unmaskedPii.rawPassport : customer.maskedPassport}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-[11px]">
              <span className="text-slate-400">Marketing Consent:</span>
              <span className={`font-bold ${customer.consentMarketing ? 'text-teal' : 'text-slate-400'}`}>
                {customer.consentMarketing ? '✓ Opted In' : '✗ No Consent (Transactional Only)'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-400">Preferred Channel:</span>
              <span className="font-bold text-navy">{customer.preferredChannel}</span>
            </div>
          </div>

          {/* LTV & Booking Volume */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Lifetime Travel Value</span>
            <div className="my-2">
              <span className="text-2xl font-extrabold text-teal">৳ {customer.lifetimeValueBDT.toLocaleString()}</span>
              <p className="text-[11px] text-slate-400 mt-0.5">Calculated from confirmed trips</p>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
              <span className="text-slate-500">Total Bookings:</span>
              <span className="font-bold text-navy">{customer.totalBookingsCount} Completed</span>
            </div>
          </div>

          {/* Tags & Quick Status */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer Taxonomy</span>
            <div className="flex flex-wrap gap-1.5">
              {customer.tags && customer.tags.length > 0 ? (
                customer.tags.map((t: any) => (
                  <span
                    key={t.id}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: t.color || '#14B8A6' }}
                  >
                    {t.name}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">No tags assigned</span>
              )}
            </div>
            <div className="pt-2 text-xs text-slate-500 border-t border-slate-100">
              Language Preference: <span className="font-bold text-navy">{customer.language.toUpperCase()}</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-slate-200 flex items-center gap-4 text-xs font-bold">
          <button
            onClick={() => setActiveTab('bookings')}
            className={`pb-3 transition border-b-2 ${
              activeTab === 'bookings' ? 'border-navy text-navy' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Bookings & Trips ({customer.bookings?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`pb-3 transition border-b-2 ${
              activeTab === 'tickets' ? 'border-navy text-navy' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Support Tickets ({customer.supportTickets?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('conversations')}
            className={`pb-3 transition border-b-2 ${
              activeTab === 'conversations' ? 'border-navy text-navy' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Message History
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`pb-3 transition border-b-2 ${
              activeTab === 'tasks' ? 'border-navy text-navy' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Tasks ({customer.crmTasks?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`pb-3 transition border-b-2 ${
              activeTab === 'notes' ? 'border-navy text-navy' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Team Notes ({customer.supportNotes?.length || 0})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'bookings' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="p-3.5">PNR / Ref</th>
                    <th className="p-3.5">Vertical</th>
                    <th className="p-3.5">Details</th>
                    <th className="p-3.5">Total Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customer.bookings?.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">No booking records found.</td>
                    </tr>
                  ) : (
                    customer.bookings.map((b: any) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="p-3.5 font-mono font-bold text-navy">{b.bookingReference}</td>
                        <td className="p-3.5 font-semibold text-slate-700">{b.bookingType}</td>
                        <td className="p-3.5 text-slate-600">
                          {b.items?.[0]?.title || 'Travel reservation'}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900">৳ {b.totalAmount.toLocaleString()}</td>
                        <td className="p-3.5">
                          <span className="font-semibold text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-500">{new Date(b.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'tickets' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-xs">
            {customer.supportTickets?.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No support tickets for this customer.</div>
            ) : (
              customer.supportTickets.map((t: any) => (
                <div key={t.id} className="p-4 flex items-center justify-between hover:bg-slate-50/60">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-navy text-xs">{t.ticketNumber}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {t.category}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-900 mt-1">{t.subject}</h4>
                    {t.resolutionNotes && (
                      <p className="text-[11px] text-emerald-700 mt-0.5">Resolution: {t.resolutionNotes}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                      {t.status}
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-1">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase">Follow-Up Action Items</h3>
              <button
                onClick={() => setShowTaskModal(true)}
                className="text-xs font-bold text-navy hover:text-teal"
              >
                + Add Task
              </button>
            </div>
            {customer.crmTasks?.length === 0 ? (
              <p className="text-xs text-slate-400">No tasks currently scheduled.</p>
            ) : (
              <div className="space-y-2">
                {customer.crmTasks.map((task: any) => (
                  <div key={task.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{task.title}</p>
                      {task.description && <p className="text-slate-500 text-[11px]">{task.description}</p>}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                        Due: {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <h3 className="text-xs font-bold text-slate-700 uppercase">Internal Staff Notes</h3>
            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={2}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Write private observation or customer preference..."
                className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal"
              />
              <button
                type="submit"
                disabled={addingNote || !newNote.trim()}
                className="px-4 py-1.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-lg transition disabled:opacity-50"
              >
                {addingNote ? 'Saving...' : 'Add Note'}
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {customer.supportNotes?.map((n: any) => (
                <div key={n.id} className="p-3 bg-slate-50 rounded border border-slate-100 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-bold text-slate-700">{n.authorName}</span>
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-slate-700">{n.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* PII Reveal Modal */}
      {showPiiModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <span>Access Sensitive Customer PII</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              In accordance with <strong className="text-slate-900">Non-Negotiable Rule 1</strong>, customer identity documents and unmasked payment details are protected. Viewing unmasked PII will be permanently logged in the compliance audit trail.
            </p>
            <form onSubmit={handleRevealPii} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mandatory Business Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={piiReason}
                  onChange={(e) => setPiiReason(e.target.value)}
                  placeholder="e.g. Bangladesh Railway counter ticket validation request for passenger NID matching..."
                  className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPiiModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revealingPii || piiReason.trim().length < 5}
                  className="px-4 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold transition disabled:opacity-50"
                >
                  {revealingPii ? 'Logging Access...' : 'Authorize & Reveal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Follow-Up Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="font-bold text-base text-navy">Schedule Follow-Up Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Task Title <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Call customer regarding VIP Coxs Bazar upgrade..."
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Due Date <span className="text-rose-500">*</span></label>
                <input
                  type="date"
                  required
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-navy text-white font-bold"
                >
                  Schedule Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
