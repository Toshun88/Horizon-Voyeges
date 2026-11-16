'use client';

import React from 'react';
import {
  FileCheck,
  CreditCard,
  BadgePercent,
  Headphones,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

export function WhyBookWithUs() {
  const { t } = useTranslation();

  const features = [
    {
      icon: FileCheck,
      title: 'Instant E-Tickets & Vouchers',
      titleBn: 'তাৎক্ষণিক ই-টিকেট ও ভাউচার',
      desc: 'No waiting. Receive your confirmed airline PNR, hotel voucher, and digital ticket within seconds of checkout.',
      descBn: 'পেমেন্টের সাথে সাথেই পেয়ে যান কনফার্মড এয়ারলাইন্স পিএনআর ও ডাউনলোডযোগ্য ই-টিকেট।',
      color: 'text-brand-orange bg-amber-50',
    },
    {
      icon: CreditCard,
      title: 'Seamless Local Payments',
      titleBn: 'বিকাশ ও স্থানীয় কার্ডে পেমেন্ট',
      desc: 'Pay effortlessly using bKash, Nagad, Rocket, Visa, Mastercard, AMEX, or pay-at-office reservation.',
      descBn: 'বিকাশ, নগদ, রকেট এবং বাংলাদেশের যেকোনো ব্যাংকের ক্রেডিট/ডেবিট কার্ডে নিরাপদ পেমেন্ট।',
      color: 'text-brand-teal bg-teal-50',
    },
    {
      icon: BadgePercent,
      title: 'Zero Hidden Fees',
      titleBn: 'স্বচ্ছ মূল্য - কোনো গোপন চার্জ নেই',
      desc: 'Transparent pricing from search to checkout. The fare you see includes all civil aviation taxes and fees.',
      descBn: 'সার্চে যে ভাড়া দেখবেন, চেকআউটেও ঠিক সেটাই থাকবে। কোনো অতিরিক্ত হিডেন চার্জ নেই।',
      color: 'text-blue-600 bg-blue-50',
    },
    {
      icon: Headphones,
      title: '24/7 Expert Bangla Support',
      titleBn: '২৪/৭ সার্বক্ষণিক বাংলা ও ইংলিশ সাপোর্ট',
      desc: 'Our dedicated travel support specialists in Dhaka are available around the clock via hotline and WhatsApp.',
      descBn: 'যেকোনো প্রয়োজনে আমাদের অভিজ্ঞ ট্রাভেল টিম আপনার পাশে রয়েছে দিন-রাত ২৪ ঘণ্টা।',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      icon: ShieldCheck,
      title: 'Govt. Licensed & IATA Certified',
      titleBn: 'সরকারি ও আইএটিএ অনুমোদিত',
      desc: 'Fully accredited by Civil Aviation Authority of Bangladesh (CAAB) and international airlines association.',
      descBn: 'বেসামরিক বিমান চলাচল কর্তৃপক্ষ (CAAB) এবং আন্তর্জাতিক এয়ারলাইন্স সংস্থা দ্বারা অনুমোদিত।',
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      icon: Sparkles,
      title: 'Exclusive Deals & Cashbacks',
      titleBn: 'বিশেষ ডিসকাউন্ট ও ক্যাশব্যাক',
      desc: 'Save more on every journey with direct bank partnership promotions, MFS cashbacks, and promo codes.',
      descBn: 'শীর্ষস্থানীয় ব্যাংক ও মোবাইল ওয়ালেটের মেগা অফার ও প্রোমো কোডে সাশ্রয় করুন প্রতি ট্রিপে।',
      color: 'text-rose-600 bg-rose-50',
    },
  ];

  return (
    <section className="py-14 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
            The Horizon Advantage
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
            {t('home.whyUsTitle')}
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            {t('home.whyUsSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-brand-navy hover:bg-white transition-all duration-200 shadow-sm hover:shadow-card group"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 duration-200 ${feat.color}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-1.5 group-hover:text-brand-navy">
                  {feat.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default WhyBookWithUs;
