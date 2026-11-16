import React from 'react';
import Link from 'next/link';
import { Compass, Home, PhoneCall, Plane } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[75vh] bg-brand-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-float text-center space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-amber-50 text-brand-orange flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8 animate-spin" style={{ animationDuration: '8s' }} />
        </div>

        <div>
          <span className="text-4xl font-extrabold text-brand-navy font-mono block">404</span>
          <h1 className="text-xl font-extrabold text-brand-navy mt-1">
            Destination Not Found
          </h1>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            The flight path or page you are looking for has been moved, rescheduled, or does not exist.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <Link
            href="/"
            className="flex-1 py-3 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            <span>Return to Home</span>
          </Link>
          <Link
            href="/flights"
            className="flex-1 py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Plane className="w-4 h-4 text-brand-navy" />
            <span>Search Flights</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400">
          Need immediate booking assistance? Call 24/7 hotline <strong>+880 9612 004488</strong>
        </div>
      </div>
    </div>
  );
}
