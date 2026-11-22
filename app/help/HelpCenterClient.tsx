'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  HelpCircle,
  Search,
  BookOpen,
  Bus,
  Train,
  Ship,
  Plane,
  CreditCard,
  FileCheck,
  Phone,
  MessageSquare,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  CheckCircle,
} from 'lucide-react';

interface FAQ {
  id: string;
  slug: string;
  category: string;
  titleEn: string;
  titleBn: string;
  contentEn: string;
  contentBn: string;
}

export default function HelpCenterClient() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [openSlug, setOpenSlug] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());

    fetch(`/api/help/faqs?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setFaqs(d.faqs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedCategory, searchQuery]);

  const categories = [
    { id: 'ALL', name: 'All Categories', icon: BookOpen },
    { id: 'BUS', name: 'Bus Ticketing', icon: Bus },
    { id: 'TRAIN', name: 'Railway / Train', icon: Train },
    { id: 'LAUNCH', name: 'River Launch Cabins', icon: Ship },
    { id: 'FLIGHT', name: 'Flights & Baggage', icon: Plane },
    { id: 'PAYMENT_REFUND', name: 'Payments & Refunds', icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-navy via-navy-light to-navy text-white py-12 px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs font-semibold text-orange">
            <HelpCircle className="w-4 h-4" /> Horizon Voyages Knowledge Base
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            How can our travel team help you today?
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Search verified Bangladesh travel policies, refund calculators, railway e-ticket procedures, and launch schedules.
          </p>

          {/* Search Box */}
          <div className="max-w-xl mx-auto relative mt-6">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              aria-label="Search help topics and FAQs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic, e.g. 'refund', 'cancellation', 'train NID', 'launch cabin'..."
              className="w-full pl-11 pr-24 py-3 text-sm rounded-xl text-slate-900 border-none shadow-lg focus:ring-2 focus:ring-orange focus:outline-none"
            />
            <div className="absolute right-2 top-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`text-[10px] font-bold px-2 py-1 rounded ${language === 'en' ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                className={`text-[10px] font-bold px-2 py-1 rounded ${language === 'bn' ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                বাংলা
              </button>
            </div>
          </div>

          {/* Quick Action Pills */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3 text-xs">
            <Link
              href="/help/requests"
              className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-1.5 rounded-full flex items-center gap-1.5 font-medium transition"
            >
              <FileCheck className="w-3.5 h-3.5 text-teal" /> Track My Request / Ticket
            </Link>
            <Link
              href="/help/status"
              className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-1.5 rounded-full flex items-center gap-1.5 font-medium transition"
            >
              <CheckCircle className="w-3.5 h-3.5 text-orange" /> Operational Status Page
            </Link>
            <a
              href="https://wa.me/8801675360022"
              target="_blank"
              rel="noreferrer"
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-full flex items-center gap-1.5 font-semibold transition"
            >
              <MessageSquare className="w-3.5 h-3.5" /> 24/7 WhatsApp Concierge
            </a>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((c) => {
            const Icon = c.icon;
            const isSelected = selectedCategory === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  isSelected
                    ? 'bg-navy text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-orange' : 'text-slate-500'}`} />
                {c.name}
              </button>
            );
          })}
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-12 text-xs text-slate-400">Loading articles...</div>
          ) : faqs.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">No articles found matching your query.</p>
              <p className="text-xs text-slate-500">
                Need immediate help? Reach our 24/7 desk at <span className="font-bold">+8801675360022</span>.
              </p>
            </div>
          ) : (
            faqs.map((f) => {
              const isOpen = openSlug === f.slug;
              const title = language === 'bn' ? f.titleBn : f.titleEn;
              const content = language === 'bn' ? f.contentBn : f.contentEn;

              return (
                <div
                  key={f.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs transition"
                >
                  <button
                    onClick={() => setOpenSlug(isOpen ? null : f.slug)}
                    className="w-full p-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {f.category}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">{title}</h3>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="p-4 pt-0 border-t border-slate-100 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50/50">
                      {content}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Need more help card */}
        <div className="bg-gradient-to-r from-teal-50 to-sky-50 border border-teal-200 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-sm font-bold text-navy">Still have questions or need assistance?</h3>
            <p className="text-xs text-slate-600">
              Our travel specialists in Gulshan and Airport counters are available 24/7.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/contact"
              className="text-xs font-bold bg-navy hover:bg-navy-light text-white px-4 py-2 rounded-lg transition"
            >
              Contact Us
            </Link>
            <a
              href="tel:+8809612004488"
              className="text-xs font-bold bg-white text-navy border border-slate-200 hover:bg-slate-50 px-4 py-2 rounded-lg transition"
            >
              Hotline: 09612-004488
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
