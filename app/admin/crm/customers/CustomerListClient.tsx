'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  Eye,
  ShieldCheck,
  Star,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { CrmService } from '@/lib/crm/crmService';

export default function CustomerListClient() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vipOnly, setVipOnly] = useState(false);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (search.trim()) p.set('search', search.trim());
      if (vipOnly) p.set('vip', 'true');

      const res = await fetch(`/api/crm/customers?${p.toString()}`);
      const data = await res.json();
      if (data.success) {
        setCustomers(data.customers);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [vipOnly]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <Users className="w-5 h-5 text-orange" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Customer Directory (360° CRM)</h1>
            <p className="text-xs text-slate-300">Masked PII by Default • Verified Lifetime Travel Value • Compliance Logging</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/crm/pipeline"
            className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md font-semibold transition"
          >
            Sales Pipeline
          </Link>
          <Link
            href="/admin/support/inbox"
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3 py-1.5 rounded-md transition"
          >
            Support Inbox
          </Link>
        </div>
      </header>

      <div className="flex-1 p-6 space-y-4 max-w-7xl mx-auto w-full">
        {/* Controls */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchCustomers()}
                placeholder="Search by customer name, phone, email..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-teal"
              />
            </div>
            <button
              onClick={() => setVipOnly(!vipOnly)}
              className={`px-3 py-1.5 rounded-md font-semibold text-xs transition ${
                vipOnly ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              VIP Only
            </button>
          </div>
          <button
            onClick={fetchCustomers}
            title="Refresh"
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Customer Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="p-3.5">Customer Name</th>
                  <th className="p-3.5">Masked Contact</th>
                  <th className="p-3.5">Preferred Channel</th>
                  <th className="p-3.5">Total Trips</th>
                  <th className="p-3.5">Lifetime Value</th>
                  <th className="p-3.5">Marketing Consent</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">Loading customers...</td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">No customers found.</td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{c.name}</span>
                          {c.isVip && (
                            <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                              VIP
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-600 space-y-0.5">
                        <p>{c.maskedPhone || 'No phone'}</p>
                        <p className="text-[10px] text-slate-400">{c.maskedEmail || 'No email'}</p>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-navy">{c.preferredChannel}</span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-800">{c.totalBookingsCount}</td>
                      <td className="p-3.5 font-bold text-teal">
                        ৳ {((Number(c.lifetimeValuePaisa || 0)) / 100).toLocaleString()}
                      </td>
                      <td className="p-3.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          c.consentMarketing ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {c.consentMarketing ? 'Opted In' : 'No Consent'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <Link
                          href={`/admin/crm/customers/${c.id}`}
                          className="text-xs bg-navy text-white hover:bg-navy-light font-bold px-3 py-1 rounded inline-flex items-center gap-1 transition"
                        >
                          View 360° <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
