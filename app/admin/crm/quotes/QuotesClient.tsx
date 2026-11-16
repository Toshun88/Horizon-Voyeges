'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Printer,
  Share2,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Building,
} from 'lucide-react';

interface Quote {
  id: string;
  quoteNumber: string;
  title: string;
  destination: string;
  paxCount: number;
  totalBDT: number;
  validUntil: string;
  status: string;
  createdAt: string;
  convertedBookingId: string | null;
  convertedBooking?: {
    bookingReference: string;
  };
  customer?: {
    name: string;
    primaryPhone: string | null;
  };
  itineraryJson: string;
  inclusionsJson: string;
  exclusionsJson: string;
}

export default function QuotesClient() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedQuoteForPrint, setSelectedQuoteForPrint] = useState<Quote | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [paxCount, setPaxCount] = useState(2);
  const [subtotalBDT, setSubtotalBDT] = useState<number>(35000);
  const [taxBDT, setTaxBDT] = useState<number>(0);
  const [discountBDT, setDiscountBDT] = useState<number>(0);
  const [itinerary, setItinerary] = useState<Array<{ day: number; title: string; details: string }>>([
    { day: 1, title: 'Arrival & Hotel Check-in', details: 'Airport/Counter pickup and private AC vehicle transfer to resort.' },
    { day: 2, title: 'Guided Sightseeing & Sunset Tour', details: 'Full day sightseeing excursion with private chauffeur and lunch.' },
  ]);
  const [inclusions, setInclusions] = useState<string>('AC Transport, 3-Star/5-Star Hotel Stay, Daily Buffet Breakfast');
  const [exclusions, setExclusions] = useState<string>('Personal expenses, Laundry, Optional water sports');

  const fetchQuotes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/quotes');
      const data = await res.json();
      if (data.success) {
        setQuotes(data.quotes);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !destination.trim()) return;

    try {
      const res = await fetch('/api/crm/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          destination: destination.trim(),
          paxCount,
          subtotalBDT,
          taxBDT,
          discountBDT,
          itinerary,
          inclusions: inclusions.split(',').map((s) => s.trim()).filter(Boolean),
          exclusions: exclusions.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        setTitle('');
        setDestination('');
        fetchQuotes();
      } else {
        alert(data.error || 'Failed to create quote');
      }
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleConvertToBooking = async (quoteId: string) => {
    if (!confirm('Are you sure you want to convert this quote to an official confirmed booking?')) return;

    setConvertingId(quoteId);
    try {
      const res = await fetch(`/api/crm/quotes/${quoteId}/convert`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchQuotes();
      } else {
        alert(data.error || 'Conversion failed');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setConvertingId(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <FileText className="w-5 h-5 text-orange" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Itinerary Quotations & Contracts</h1>
            <p className="text-xs text-slate-300">Custom Travel Packages • One-Click Booking Conversion • Branded PDFs</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3.5 py-1.5 rounded-md flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Build Quotation
          </button>
          <Link
            href="/admin/crm/pipeline"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Sales Pipeline
          </Link>
          <Link
            href="/admin"
            className="text-xs bg-white/10 hover:bg-white/20 text-white font-medium px-3 py-1.5 rounded-md transition"
          >
            Admin Panel
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 space-y-4 max-w-7xl mx-auto w-full print:hidden">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="p-3.5">Quote #</th>
                  <th className="p-3.5">Itinerary Title</th>
                  <th className="p-3.5">Destination</th>
                  <th className="p-3.5">Pax</th>
                  <th className="p-3.5">Total Amount</th>
                  <th className="p-3.5">Valid Until</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">Loading quotations...</td>
                  </tr>
                ) : quotes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">No quotes generated yet.</td>
                  </tr>
                ) : (
                  quotes.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-mono font-bold text-navy">{q.quoteNumber}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{q.title}</td>
                      <td className="p-3.5 text-slate-700">{q.destination}</td>
                      <td className="p-3.5">{q.paxCount}</td>
                      <td className="p-3.5 font-bold text-teal">৳ {q.totalBDT.toLocaleString()}</td>
                      <td className="p-3.5 text-slate-500">{new Date(q.validUntil).toLocaleDateString()}</td>
                      <td className="p-3.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          q.status === 'CONVERTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {q.status}
                        </span>
                        {q.convertedBooking && (
                          <span className="block text-[9px] text-teal font-mono mt-0.5">
                            {q.convertedBooking.bookingReference}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-1">
                        <button
                          onClick={() => setSelectedQuoteForPrint(q)}
                          className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-1 rounded transition"
                        >
                          View / Print
                        </button>
                        {q.status !== 'CONVERTED' && (
                          <button
                            onClick={() => handleConvertToBooking(q.id)}
                            disabled={convertingId === q.id}
                            className="text-xs bg-teal hover:bg-teal-dark text-white font-bold px-2.5 py-1 rounded transition"
                          >
                            {convertingId === q.id ? 'Converting...' : 'Convert to Booking'}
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

      {/* Printable Branded PDF Modal / View */}
      {selectedQuoteForPrint && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-3xl w-full p-8 shadow-2xl space-y-6 text-slate-800 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 print:hidden">
              <span className="font-bold text-xs text-slate-500 uppercase">Official Quotation Preview</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-navy text-white text-xs font-bold rounded flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
                <button
                  onClick={() => setSelectedQuoteForPrint(null)}
                  className="text-slate-400 font-bold px-2 text-xl"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Branded Sheet Body */}
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b-2 border-navy pb-4">
                <div>
                  <h2 className="text-xl font-black text-navy tracking-tight">HORIZON VOYAGES</h2>
                  <p className="text-xs text-slate-500">A Next-Generation Travel & Tour Operator</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    CAAB License: AT/3891/2024 • IATA Accredited: 42-3 9102 4
                  </p>
                  <p className="text-[10px] text-slate-400">Level 4, Plot 12, Gulshan Avenue, Dhaka-1212</p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-sm font-bold text-navy">{selectedQuoteForPrint.quoteNumber}</span>
                  <p className="text-xs text-slate-500">Date: {new Date(selectedQuoteForPrint.createdAt).toLocaleDateString()}</p>
                  <p className="text-xs text-rose-600 font-semibold">
                    Valid Until: {new Date(selectedQuoteForPrint.validUntil).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Title & Overview */}
              <div>
                <h3 className="text-base font-bold text-navy">{selectedQuoteForPrint.title}</h3>
                <p className="text-xs text-slate-600">
                  Destination: {selectedQuoteForPrint.destination} • Travelers: {selectedQuoteForPrint.paxCount} Pax
                </p>
              </div>

              {/* Price Breakdown */}
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 block uppercase font-bold">Total Package Price</span>
                  <span className="text-2xl font-black text-teal">৳ {selectedQuoteForPrint.totalBDT.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 block">All statutory taxes and fees included</span>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <p>Bank: BRAC Bank PLC</p>
                  <p>A/C: 1501204859600001 (Gulshan Branch)</p>
                </div>
              </div>

              {/* Itinerary Accordion / Table */}
              <div>
                <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-2">Day-by-Day Itinerary</h4>
                <div className="space-y-2 text-xs">
                  {JSON.parse(selectedQuoteForPrint.itineraryJson || '[]').map((it: any) => (
                    <div key={it.day} className="p-3 bg-slate-50 rounded border border-slate-100">
                      <span className="font-bold text-navy">Day {it.day}: {it.title}</span>
                      <p className="text-slate-600 text-[11px] mt-1">{it.details}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inclusions / Exclusions */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-emerald-50/50 rounded border border-emerald-100">
                  <span className="font-bold text-emerald-800 block mb-1">Inclusions:</span>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                    {JSON.parse(selectedQuoteForPrint.inclusionsJson || '[]').map((inc: string, idx: number) => (
                      <li key={idx}>{inc}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 bg-rose-50/50 rounded border border-rose-100">
                  <span className="font-bold text-rose-800 block mb-1">Exclusions:</span>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                    {JSON.parse(selectedQuoteForPrint.exclusionsJson || '[]').map((exc: string, idx: number) => (
                      <li key={idx}>{exc}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Footer */}
              <div className="text-[10px] text-slate-400 border-t border-slate-200 pt-3 text-center">
                Horizon Voyages Bangladesh • Hotline: +8809612004488 • WhatsApp: +8801675360022 • support@horizonvoyages.com
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Quote Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-4 text-xs my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-base text-navy">Generate Custom Quotation</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 font-bold text-lg">×</button>
            </div>
            <form onSubmit={handleCreateQuote} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Quotation Title <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 4D3N Sylhet Tea Garden & Sreemangal Luxury Tour"
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Destination <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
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
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Subtotal (BDT)</label>
                  <input
                    type="number"
                    required
                    value={subtotalBDT}
                    onChange={(e) => setSubtotalBDT(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-md font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tax / VAT (BDT)</label>
                  <input
                    type="number"
                    value={taxBDT}
                    onChange={(e) => setTaxBDT(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Discount (BDT)</label>
                  <input
                    type="number"
                    value={discountBDT}
                    onChange={(e) => setDiscountBDT(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Inclusions (Comma-separated)</label>
                <input
                  type="text"
                  value={inclusions}
                  onChange={(e) => setInclusions(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-md"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Exclusions (Comma-separated)</label>
                <input
                  type="text"
                  value={exclusions}
                  onChange={(e) => setExclusions(e.target.value)}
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
                  Save & Generate Quote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
