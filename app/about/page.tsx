import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Award, Users, Globe, MapPin, Heart, ArrowRight } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Horizon Voyages | Leading Bangladeshi Online Travel Agency',
  description: 'Learn about Horizon Voyages, our journey, leadership, CAAB licensing, IATA accreditation, and our mission to simplify travel for 170 million Bangladeshis.',
};

export default function AboutPage() {
  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Header */}
      <div className="bg-brand-navy text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center space-y-3">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider block">
            Our Story & Legacy
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white">
            Redefining Travel in Bangladesh
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Founded with the belief that booking a flight, beach resort or spiritual Umrah pilgrimage should be transparent, effortless, and tailored to local Bangladeshi travelers.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        {/* Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-brand-orange flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-brand-navy text-lg">100% Certified & Transparent</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Fully approved by the Civil Aviation Authority of Bangladesh (CAAB License: {APP_CONFIG.civilAviationLicense}) and accredited by IATA. Zero hidden markups or payment fees.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-brand-teal flex items-center justify-center font-bold">
              <Globe className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-brand-navy text-lg">Global Inventory, Local Ease</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Direct API integrations with 400+ international carriers and verified Bangladeshi eco-resorts, payable instantly via bKash, Nagad, Rocket, and domestic credit cards.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-brand-navy text-lg">Customer-First Service</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our 24/7 concierge operations team based in Gulshan, Dhaka is available by phone, WhatsApp, and email to assist with schedule adjustments, baggage queries, and refunds.
            </p>
          </div>
        </div>

        {/* Narrative Section */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-6 max-w-4xl mx-auto">
          <h2 className="text-2xl font-extrabold text-brand-navy">
            Building the Digital Travel Bridge of Bangladesh
          </h2>
          <div className="text-sm text-slate-700 leading-relaxed space-y-4">
            <p>
              For decades, Bangladeshi travelers faced fragmented booking experiences: queuing in crowded airline sales offices, calling multiple middleman agents for bus seats, and encountering sudden hidden charges at checkout.
            </p>
            <p>
              <strong>Horizon Voyages</strong> was established to change this paradigm. We engineered a robust, mobile-first travel ecosystem where every flight seat, resort villa, and coach seat is confirmed in real-time with an instant digital e-ticket.
            </p>
            <p>
              Whether it is a weekend cloud tour to Sajek Valley, a business meeting in Dubai, or a sacred Umrah with your parents, Horizon Voyages stands as your trusted, unwavering travel partner.
            </p>
          </div>

          <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              <span>Registered Headquarters: </span>
              <strong className="text-slate-800">{APP_CONFIG.officeAddress}</strong>
            </div>
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <span>Get in Touch</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
