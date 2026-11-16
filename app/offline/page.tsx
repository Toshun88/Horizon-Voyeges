'use client';

import React from 'react';
import { WifiOff, RotateCcw, Phone, MessageSquare, ShieldCheck } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-float text-center space-y-6">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <WifiOff className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-brand-navy">
            You Are Currently Offline
          </h1>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            It looks like your internet connection was interrupted. Please check your mobile data or Wi-Fi settings.
          </p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-left space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <ShieldCheck className="w-4 h-4 text-brand-teal" />
            <span>Already have an active booking?</span>
          </div>
          <p>
            Your confirmed PNR and e-ticket were sent directly via SMS to your mobile phone and can be shown to airport or bus counters without an internet connection.
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => window.location.reload()}
            className="w-full py-3.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry Connection</span>
          </button>

          <a
            href="tel:+8809612004488"
            className="w-full py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors touch-target"
          >
            <Phone className="w-4 h-4 text-brand-orange" />
            <span>24/7 Hotline: +880 9612 004488</span>
          </a>
        </div>
      </div>
    </div>
  );
}
