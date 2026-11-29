'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Send,
  Heart,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { APP_CONFIG } from '@/lib/constants';
import { useTranslation } from '@/lib/translations';

export function Footer() {
  const { t, locale } = useTranslation();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail) {
      setSubscribed(true);
      setNewsletterEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <footer className="bg-brand-navy text-slate-300 pt-16 pb-32 sm:pb-28 lg:pb-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Newsletter & Assistance Banner */}
        <div className="bg-gradient-to-r from-brand-navy-light to-[#0F355E] rounded-2xl p-6 sm:p-10 mb-16 border border-slate-700/60 shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange/20 text-brand-orange text-xs font-semibold mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Horizon Privilege Club</span>
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t('home.newsletterTitle')}
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              {t('home.newsletterSub')}
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="w-full lg:w-auto flex-1 max-w-md">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                aria-label="Newsletter email address"
                placeholder="Enter your email address"
                className="w-full px-4 py-3 rounded-xl bg-white/10 text-white placeholder-slate-400 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-orange text-sm backdrop-blur-sm"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold text-sm transition-all duration-150 flex items-center justify-center gap-2 whitespace-nowrap shadow-md"
              >
                <Send className="w-4 h-4" />
                <span>{subscribed ? 'Subscribed!' : t('home.subscribe')}</span>
              </button>
            </div>
            {subscribed && (
              <p className="text-xs text-brand-teal mt-2">
                Thank you for subscribing! Check your inbox for exclusive travel vouchers.
              </p>
            )}
          </form>
        </div>

        {/* 4-Column Links Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          {/* Col 1: About & Info */}
          <div className="lg:col-span-2 space-y-4">
            <Logo variant="light" size="md" showTagline />
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm mt-3">
              Horizon Voyages is Bangladesh's pioneering next-generation online travel agency. Seamlessly booking domestic and international flights, certified eco-resorts, verified holiday packages, and spiritual Umrah journeys with local payment gateways.
            </p>

            <div className="space-y-2 text-xs text-slate-300 pt-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>{APP_CONFIG.officeAddress}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-teal shrink-0" />
                <span>Hotline: {APP_CONFIG.hotline} (24/7)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-orange shrink-0" />
                <span>Email: {APP_CONFIG.supportEmail}</span>
              </div>
            </div>
          </div>

          {/* Col 2: Services */}
          <div>
            <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">
              Explore Services
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/flights" className="hover:text-brand-orange transition-colors">
                  Domestic Flight Tickets
                </Link>
              </li>
              <li>
                <Link href="/flights" className="hover:text-brand-orange transition-colors">
                  International Air Tickets
                </Link>
              </li>
              <li>
                <Link href="/hotels" className="hover:text-brand-orange transition-colors">
                  Cox's Bazar Hotel Booking
                </Link>
              </li>
              <li>
                <Link href="/hotels" className="hover:text-brand-orange transition-colors">
                  Sylhet & Sreemangal Resorts
                </Link>
              </li>
              <li>
                <Link href="/holidays" className="hover:text-brand-orange transition-colors">
                  Sajek Valley Cloud Tour
                </Link>
              </li>
              <li>
                <Link href="/holidays" className="hover:text-brand-orange transition-colors">
                  Hajj & Umrah Pilgrimages
                </Link>
              </li>
              <li>
                <Link href="/visa" className="hover:text-brand-orange transition-colors">
                  Thailand & Dubai eVisa
                </Link>
              </li>
              <li>
                <Link href="/bus-launch" className="hover:text-brand-orange transition-colors">
                  Shohagh & Green Line Bus
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Company & Business */}
          <div>
            <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">
              Horizon Corporate
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/about" prefetch={false} className="hover:text-brand-orange transition-colors">
                  About Horizon Voyages
                </Link>
              </li>
              <li>
                <Link href="/corporate" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Corporate Travel Desk
                </Link>
              </li>
              <li>
                <Link href="/offers" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Bank & bKash Offers
                </Link>
              </li>
              <li>
                <Link href="/destinations" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Destinations Directory
                </Link>
              </li>
              <li>
                <Link href="/blog" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Travel Inspiration Blog
                </Link>
              </li>
              <li>
                <Link href="/contact" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Contact & Head Office
                </Link>
              </li>
              <li>
                <Link href="/manage-booking" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Track Your Booking
                </Link>
              </li>
              <li>
                <Link href="/admin" prefetch={false} className="hover:text-brand-orange transition-colors text-brand-orange font-semibold">
                  Admin Portal &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Trust & Policies */}
          <div>
            <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">
              Trust & Security
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/faq" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/terms" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Privacy & Data Policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" prefetch={false} className="hover:text-brand-orange transition-colors">
                  Refund & Cancellation Policy
                </Link>
              </li>
              <li className="pt-2">
                <span className="block text-[11px] text-slate-400">Civil Aviation License:</span>
                <span className="font-semibold text-white text-xs">{APP_CONFIG.civilAviationLicense}</span>
              </li>
              <li>
                <span className="block text-[11px] text-slate-400">IATA Numeric Code:</span>
                <span className="font-semibold text-white text-xs">{APP_CONFIG.iataAccreditation}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Payment and Accreditation Strip */}
        <div className="py-8 flex flex-col md:flex-row items-center justify-between gap-6 border-b border-slate-800">
          <div>
            <span className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
              Authorized Payment Partners in Bangladesh
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded bg-white text-[#D12053] font-bold text-xs tracking-tight shadow-sm">
                bKash
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#E84D0E] font-bold text-xs tracking-tight shadow-sm">
                Nagad
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#8C3494] font-bold text-xs tracking-tight shadow-sm">
                Rocket
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#1A1F71] font-bold text-xs tracking-tight shadow-sm">
                VISA
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#EB001B] font-bold text-xs tracking-tight shadow-sm">
                Mastercard
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#006FCF] font-bold text-xs tracking-tight shadow-sm">
                AMEX
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#004B8D] font-bold text-xs tracking-tight shadow-sm">
                City Touch
              </span>
              <span className="px-3 py-1 rounded bg-white text-[#005B94] font-bold text-xs tracking-tight shadow-sm">
                EBL Skybanking
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={APP_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Us</span>
            </a>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <p>
            &copy; 2026 {APP_CONFIG.brandName} Limited. All rights reserved. Registered in Bangladesh.
          </p>
          <p className="flex items-center gap-1">
            <span>Crafted with pride in Dhaka for passionate travelers.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
