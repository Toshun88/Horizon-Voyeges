'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Search,
  Send,
  Ticket,
  Clock,
  CheckCircle2,
  Users,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

export default function DisruptionsClient() {
  const [vertical, setVertical] = useState('TRAIN');
  const [serviceTitle, setServiceTitle] = useState('');
  const [disruptionReason, setDisruptionReason] = useState('Dense winter fog causing multi-hour timetable delay');
  const [delayHours, setDelayHours] = useState(3);
  const [channel, setChannel] = useState('WHATSAPP');

  // Search Results
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [affectedBookings, setAffectedBookings] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Broadcasting State
  const [broadcasting, setBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState<any | null>(null);

  // Waiver Refund
  const [refundingId, setRefundingId] = useState<string | null>(null);

  const handleIdentify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingSearch(true);
    setBroadcastResult(null);

    try {
      const res = await fetch('/api/crm/disruptions/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vertical,
          serviceTitle: serviceTitle.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAffectedBookings(data.bookings);
        setSelectedIds(data.bookings.map((b: any) => b.id));
      } else {
        alert(data.error || 'Failed to search bookings');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleBroadcast = async () => {
    if (selectedIds.length === 0) {
      alert('Please select at least one affected booking to notify.');
      return;
    }

    if (!confirm(`Broadcast urgent alert to ${selectedIds.length} affected passengers and open priority support tickets?`)) return;

    setBroadcasting(true);
    try {
      const res = await fetch('/api/crm/disruptions/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingIds: selectedIds,
          disruptionReason,
          delayHours,
          serviceTitle: serviceTitle || `${vertical} Service`,
          channel,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setBroadcastResult(data);
      } else {
        alert(data.error || 'Broadcast failed');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBroadcasting(false);
    }
  };

  const handleWaiverRefund = async (bookingId: string) => {
    if (!confirm('Issue an immediate 100% full waiver refund (zero deduction) for this passenger?')) return;

    setRefundingId(bookingId);
    try {
      const res = await fetch('/api/crm/disruptions/waiver-refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId,
          reason: `Schedule Disruption: ${disruptionReason}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        // Update local status
        setAffectedBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, status: 'REFUNDED' } : b))
        );
      } else {
        alert(data.error || 'Refund failed');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setRefundingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-rose-600 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Schedule Disruption & Incident Manager</h1>
            <p className="text-xs text-slate-300">Automated Passenger Identification • Bulk Alert Dispatch • 100% Waiver Refunds</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/support/tickets"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Support Cases
          </Link>
          <Link
            href="/admin"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Admin Panel
          </Link>
        </div>
      </header>

      <div className="flex-1 p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Step 1: Disruption Search Form */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Step 1: Specify Route Disruption Event
          </h2>
          <form onSubmit={handleIdentify} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Travel Vertical</label>
                <select
                  value={vertical}
                  onChange={(e) => setVertical(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-md font-semibold"
                >
                  <option value="TRAIN">Bangladesh Railway (Train)</option>
                  <option value="BUS">Inter-District Bus</option>
                  <option value="LAUNCH">BIWTA Launch (River Port)</option>
                  <option value="FLIGHT">Domestic Flights</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Service / Operator Keyword</label>
                <input
                  type="text"
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                  placeholder="e.g. Coxs Bazar Express, Green Line, Manami..."
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimated Delay (Hours)</label>
                <input
                  type="number"
                  min={0}
                  value={delayHours}
                  onChange={(e) => setDelayHours(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Alert Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-md font-semibold"
                >
                  <option value="WHATSAPP">WhatsApp Message</option>
                  <option value="SMS">SMS Notification</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Disruption Reason / Notice</label>
              <input
                type="text"
                required
                value={disruptionReason}
                onChange={(e) => setDisruptionReason(e.target.value)}
                placeholder="Reason for disruption (included in passenger alert and tickets)..."
                className="w-full p-2 border border-slate-200 rounded-md"
              />
            </div>

            <button
              type="submit"
              disabled={loadingSearch}
              className="px-5 py-2 bg-navy hover:bg-navy-light text-white font-bold rounded-lg transition disabled:opacity-50 flex items-center gap-2"
            >
              <Search className="w-3.5 h-3.5" />
              {loadingSearch ? 'Querying Active Bookings...' : 'Find Affected Passengers'}
            </button>
          </form>
        </div>

        {/* Step 2: Passenger List & Broadcast Control */}
        {affectedBookings.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-4 p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {affectedBookings.length} Passengers Identified on Disrupted Schedule
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedIds.length} of {affectedBookings.length} selected for immediate notification
                </p>
              </div>

              <button
                type="button"
                onClick={handleBroadcast}
                disabled={broadcasting || selectedIds.length === 0}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {broadcasting ? 'Broadcasting Alerts...' : `Notify ${selectedIds.length} Passengers & Open Cases`}
              </button>
            </div>

            {/* Broadcast Success Banner */}
            {broadcastResult && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold">Broadcast Completed Successfully!</p>
                  <p>
                    {broadcastResult.notifiedCount} passengers received personalized messages. {broadcastResult.ticketsOpenedCount} urgent support tickets opened in the queue.
                  </p>
                </div>
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === affectedBookings.length}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? affectedBookings.map((b) => b.id) : [])
                        }
                        className="rounded text-teal"
                      />
                    </th>
                    <th className="p-3">PNR</th>
                    <th className="p-3">Passenger Name</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Trip Title</th>
                    <th className="p-3">Fare</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Waiver Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {affectedBookings.map((b) => {
                    const isChecked = selectedIds.includes(b.id);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              setSelectedIds((prev) =>
                                e.target.checked ? [...prev, b.id] : prev.filter((id) => id !== b.id)
                              );
                            }}
                            className="rounded text-teal"
                          />
                        </td>
                        <td className="p-3 font-mono font-bold text-navy">{b.bookingReference}</td>
                        <td className="p-3 font-semibold text-slate-900">{b.guestName}</td>
                        <td className="p-3 text-slate-600">{b.guestPhone}</td>
                        <td className="p-3 text-slate-700">{b.title}</td>
                        <td className="p-3 font-bold text-slate-900">৳ {b.totalAmount.toLocaleString()}</td>
                        <td className="p-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            b.status === 'REFUNDED' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {b.status !== 'REFUNDED' && (
                            <button
                              onClick={() => handleWaiverRefund(b.id)}
                              disabled={refundingId === b.id}
                              className="text-xs bg-slate-100 hover:bg-rose-50 text-rose-700 font-bold px-2.5 py-1 rounded border border-rose-200 transition"
                            >
                              {refundingId === b.id ? 'Refunding...' : '100% Refund'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
