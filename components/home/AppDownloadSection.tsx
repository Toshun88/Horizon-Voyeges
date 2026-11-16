'use client';

import React from 'react';
import { Smartphone, Bell, Ticket, Gift, QrCode } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

export function AppDownloadSection() {
  const { t } = useTranslation();

  return (
    <section className="py-14 bg-gradient-to-br from-brand-navy via-brand-navy-light to-[#07192C] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Text and features */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange/20 text-brand-orange text-xs font-bold uppercase tracking-wider">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Available for iOS & Android</span>
            </span>

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {t('home.appTitle')}
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
              {t('home.appSubtitle')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="flex items-start gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <Bell className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs">Live Gate Alerts</h4>
                  <p className="text-[11px] text-slate-400">Flight delays & boarding gate change notifications</p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <Ticket className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs">Offline Boarding</h4>
                  <p className="text-[11px] text-slate-400">Access your tickets and vouchers without internet</p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <Gift className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs">BDT 1,000 Voucher</h4>
                  <p className="text-[11px] text-slate-400">Exclusive coupon code on your first app booking</p>
                </div>
              </div>
            </div>

            {/* Store Badges */}
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <div className="px-5 py-2.5 rounded-xl bg-black border border-slate-700 flex items-center gap-3 cursor-pointer hover:border-brand-orange transition-colors shadow-lg">
                <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.8c.63-.77 1.06-1.84.95-2.91-.91.04-2.02.61-2.67 1.38-.58.67-1.09 1.76-.95 2.81 1.02.08 2.04-.51 2.67-1.28z"/>
                </svg>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase">Download on the</span>
                  <span className="font-bold text-xs text-white">Apple App Store</span>
                </div>
              </div>

              <div className="px-5 py-2.5 rounded-xl bg-black border border-slate-700 flex items-center gap-3 cursor-pointer hover:border-brand-orange transition-colors shadow-lg">
                <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186a1.597 1.597 0 0 1-.22-.816V2.63c0-.308.08-.6.219-.816zm11.235 11.238l2.67 2.67-12.082 6.89 9.412-9.56zm2.67-2.67l-2.67 2.67-9.412-9.56 12.082 6.89zm1.097 1.096l2.36 1.345c.78.444.78 1.173 0 1.618l-2.36 1.345-2.09-2.154 2.09-2.154z"/>
                </svg>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase">Get it on</span>
                  <span className="font-bold text-xs text-white">Google Play Store</span>
                </div>
              </div>
            </div>
          </div>

          {/* QR Code Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="bg-white text-brand-navy p-6 rounded-3xl shadow-2xl border border-slate-200 text-center max-w-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 mb-3 flex items-center justify-center">
                {/* Clean SVG QR code placeholder */}
                <svg className="w-44 h-44 text-brand-navy" viewBox="0 0 120 120" fill="currentColor">
                  {/* Position detection corners */}
                  <rect x="10" y="10" width="30" height="30" rx="4" />
                  <rect x="15" y="15" width="20" height="20" fill="white" />
                  <rect x="20" y="20" width="10" height="10" />

                  <rect x="80" y="10" width="30" height="30" rx="4" />
                  <rect x="85" y="15" width="20" height="20" fill="white" />
                  <rect x="90" y="20" width="10" height="10" />

                  <rect x="10" y="80" width="30" height="30" rx="4" />
                  <rect x="15" y="85" width="20" height="20" fill="white" />
                  <rect x="20" y="90" width="10" height="10" />

                  {/* Matrix dots */}
                  <rect x="46" y="12" width="6" height="6" />
                  <rect x="58" y="12" width="6" height="6" />
                  <rect x="68" y="20" width="6" height="6" />
                  <rect x="46" y="26" width="6" height="6" />
                  <rect x="58" y="26" width="6" height="6" />

                  <rect x="12" y="46" width="6" height="6" />
                  <rect x="22" y="56" width="6" height="6" />
                  <rect x="32" y="46" width="6" height="6" />
                  <rect x="12" y="66" width="6" height="6" />

                  {/* Center pattern */}
                  <rect x="46" y="46" width="28" height="28" rx="3" fill="#F5A623" />
                  <circle cx="60" cy="60" r="8" fill="white" />

                  <rect x="82" y="46" width="6" height="6" />
                  <rect x="92" y="56" width="6" height="6" />
                  <rect x="102" y="46" width="6" height="6" />
                  <rect x="82" y="66" width="6" height="6" />

                  <rect x="46" y="82" width="6" height="6" />
                  <rect x="58" y="92" width="6" height="6" />
                  <rect x="68" y="82" width="6" height="6" />
                  <rect x="46" y="102" width="6" height="6" />
                </svg>
              </div>

              <h4 className="font-extrabold text-sm text-brand-navy">
                Scan with Phone Camera
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Instantly install Horizon Voyages for iOS or Android
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AppDownloadSection;
