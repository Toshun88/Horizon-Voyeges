'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, X } from 'lucide-react';

export function CookieConsent() {
  const [accepted, setAccepted] = useState(true); // Default true until mounted to avoid layout shift

  useEffect(() => {
    const isConsentGiven = localStorage.getItem('horizon_cookie_consent');
    if (!isConsentGiven) {
      setAccepted(false);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('horizon_cookie_consent', 'true');
    setAccepted(true);
  };

  if (accepted) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto sm:left-4 z-50 max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 sm:p-5 animate-in slide-in-from-bottom duration-300">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-teal-50 text-brand-teal shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="flex-1 text-xs text-slate-600">
          <p className="font-bold text-slate-800 text-sm mb-1">We value your privacy</p>
          <p>
            Horizon Voyages uses cookies to enhance your flight search, remember your currency preferences, and ensure seamless booking. By continuing, you accept our{' '}
            <Link href="/privacy" className="text-brand-orange underline">
              Privacy Policy
            </Link>.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleAccept}
              className="px-4 py-1.5 rounded-lg bg-brand-navy hover:bg-brand-navy-light text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => setAccepted(true)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
        <button
          onClick={() => setAccepted(true)}
          className="text-slate-400 hover:text-slate-600 p-1"
          aria-label="Dismiss cookie notice"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default CookieConsent;
