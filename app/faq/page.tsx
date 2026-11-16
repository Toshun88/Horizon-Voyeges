'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HelpCircle, ChevronDown, ChevronUp, Search, MessageCircle } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';

interface FaqItem {
  q: string;
  a: string;
  cat: 'flight' | 'hotel' | 'payment' | 'visa';
}

const FAQS: FaqItem[] = [
  {
    cat: 'flight',
    q: 'How do I receive my flight e-ticket after payment?',
    a: 'Instantly! As soon as your bKash, Nagad or card payment is verified, your official airline PNR and e-ticket are generated. You can download the PDF directly from the confirmation screen, and a copy is sent to your email and via SMS to your mobile phone.',
  },
  {
    cat: 'flight',
    q: 'What is the checked baggage allowance on domestic flights in Bangladesh?',
    a: 'On domestic routes (e.g. Dhaka to Cox\'s Bazar, Sylhet, Saidpur, Chattogram), the standard economy checked baggage allowance is 20 kg on Biman Bangladesh, US-Bangla, Novoair, and Air Astra. Cabin/hand luggage allowance is 1 piece up to 7 kg.',
  },
  {
    cat: 'flight',
    q: 'Can I date-change or modify my flight ticket online?',
    a: 'Yes. You can manage your booking directly through our /manage-booking portal or contact our 24/7 hotline (+880 9612 004488). Date changes are processed according to the airline fare rules plus standard nominal airline date change fees.',
  },
  {
    cat: 'hotel',
    q: 'Is breakfast included in my hotel reservation?',
    a: 'Most 4-star and 5-star properties on Horizon Voyages (such as Sayeman Beach Resort, Royal Tulip, Grand Sultan) include complimentary buffet breakfast for 2 adults per room. The inclusions are clearly marked with a green checkmark on each room card.',
  },
  {
    cat: 'hotel',
    q: 'What are the check-in and check-out times for hotels in Bangladesh?',
    a: 'Standard check-in time across hotels and resorts in Cox\'s Bazar, Sylhet, and Dhaka is 14:00 (2:00 PM), and check-out time is strictly 12:00 PM (Noon). Early check-in is subject to room availability upon arrival at the hotel front desk.',
  },
  {
    cat: 'payment',
    q: 'Which local payment methods are accepted on Horizon Voyages?',
    a: 'We accept all major Bangladeshi mobile financial services (bKash, Nagad, DBBL Rocket) as well as domestic and international credit/debit cards (Visa, Mastercard, American Express issued by City Bank, EBL, Standard Chartered, BRAC Bank) and Pay-at-Office.',
  },
  {
    cat: 'payment',
    q: 'Are there any hidden fees or unexpected charges at checkout?',
    a: 'Absolutely none. All flight and hotel prices displayed on Horizon Voyages are 100% inclusive of Civil Aviation Authority taxes, government travel taxes, VAT, and hotel service charges. The fare you see on search is the exact amount deducted from your wallet.',
  },
  {
    cat: 'visa',
    q: 'How does Horizon Voyages assist with Thailand and Dubai visas?',
    a: 'Our certified embassy consultants perform a comprehensive document audit of your passport, bank statement, solvency certificate, and company NOC. We provide embassy-verified flight reservations and hotel vouchers, ensuring a 99.2% approval track record.',
  },
  {
    cat: 'visa',
    q: 'What is the minimum bank balance required for a Thailand tourist visa?',
    a: 'The Royal Thai Embassy in Dhaka requires an active 6-month bank statement with an ending balance of at least BDT 60,000 for individual applicants, or BDT 120,000 for families, accompanied by an official bank solvency certificate.',
  },
  {
    cat: 'flight',
    q: 'How do I request a cancellation and refund for my booking?',
    a: 'Log in to your account and go to /account, or visit /manage-booking with your reference number. Click "Request Cancellation". Our system automatically calculates your refund after deducting the standard airline cancellation penalty and initiates the transfer back to your original payment method.',
  },
  {
    cat: 'hotel',
    q: 'What documents do I need to present at hotel check-in?',
    a: 'Per Bangladesh government hotel guidelines, all adult guests must present either their original National ID card (NID), Passport, or Smart NID card along with your Horizon Voyages hotel confirmation voucher.',
  },
  {
    cat: 'payment',
    q: 'Can I pay in USD if I am traveling from abroad or using a foreign card?',
    a: 'Yes. Horizon Voyages features a real-time currency switcher (BDT / USD) in the header. If you are using an international card from the USA, UK, Canada, or Middle East, you can pay seamlessly via our SSL-encrypted Visa/Mastercard portal.',
  },
];

export default function FaqPage() {
  const [activeCat, setActiveCat] = useState<'all' | 'flight' | 'hotel' | 'payment' | 'visa'>('all');
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFaqs = FAQS.filter((f) => {
    if (activeCat !== 'all' && f.cat !== activeCat) return false;
    if (searchQuery) {
      return (
        f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.a.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return true;
  });

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Header */}
      <div className="bg-brand-navy text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-3">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider block">
            Help Center & Common Inquiries
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            Frequently Asked Questions
          </h1>
          <p className="text-slate-300 text-sm max-w-xl mx-auto">
            Find immediate answers regarding flight ticketing, luggage rules, resort reservations, bKash payments, and visa guidelines.
          </p>

          {/* Quick Search */}
          <div className="pt-4 max-w-md mx-auto">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics (e.g. baggage, refund, bKash)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/10 text-white placeholder-slate-400 text-xs border border-white/20 focus:outline-none focus:ring-2 focus:ring-brand-orange backdrop-blur-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            { id: 'all', label: 'All Questions' },
            { id: 'flight', label: 'Flight & Baggage' },
            { id: 'hotel', label: 'Hotels & Resorts' },
            { id: 'payment', label: 'Payments & Refunds' },
            { id: 'visa', label: 'Visa Guidelines' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeCat === cat.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Collapsible Accordion */}
        <div className="space-y-3">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <span className="font-bold text-slate-900 text-sm sm:text-base">
                    {faq.q}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-brand-orange shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="p-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Still Need Assistance CTA */}
        <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3 shadow-sm">
          <h3 className="font-bold text-brand-navy text-base">Still have questions?</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Our 24/7 Dhaka concierge team is available to help you via WhatsApp or hotline.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-bold hover:bg-brand-navy-light"
            >
              Contact Support Desk
            </Link>
            <a
              href={APP_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Hotline</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
