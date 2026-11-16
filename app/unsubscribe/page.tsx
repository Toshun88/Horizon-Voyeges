'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ShieldCheck, Mail, ArrowLeft } from 'lucide-react';

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const handleUnsubscribe = async () => {
    if (!token) {
      setStatus('error');
      setMsg('Missing unsubscribe security token.');
      return;
    }

    setStatus('loading');
    try {
      const res = await fetch('/api/crm/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus('success');
        setMsg(data.message);
      } else {
        setStatus('error');
        setMsg(data.error || 'Failed to unsubscribe.');
      }
    } catch (e: any) {
      setStatus('error');
      setMsg(e.message);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-8 shadow-xl text-center space-y-5">
      <div className="w-12 h-12 bg-slate-100 rounded-full mx-auto flex items-center justify-center">
        <Mail className="w-6 h-6 text-navy" />
      </div>

      <div>
        <h1 className="text-xl font-bold text-navy">Manage Marketing Preferences</h1>
        <p className="text-xs text-slate-500 mt-1">
          Horizon Voyages respects your privacy and Bangladeshi telecommunication guidelines.
        </p>
      </div>

      {status === 'idle' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
            Click below to opt out of promotional discounts, holiday offers, and newsletter broadcasts. You will still receive essential transactional messages (such as ticket confirmations and schedule disruption alerts).
          </p>
          <button
            onClick={handleUnsubscribe}
            className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition"
          >
            Confirm 1-Click Unsubscribe
          </button>
        </div>
      )}

      {status === 'loading' && (
        <p className="text-xs text-slate-500 animate-pulse">Updating your preferences...</p>
      )}

      {status === 'success' && (
        <div className="space-y-3">
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{msg}</span>
          </div>
          <Link
            href="/"
            className="inline-block text-xs font-semibold text-teal hover:underline"
          >
            Return to Horizon Voyages Homepage
          </Link>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-3">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {msg}
          </div>
          <Link
            href="/help"
            className="inline-block text-xs font-semibold text-navy hover:underline"
          >
            Contact Support Desk
          </Link>
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
        <ShieldCheck className="w-3.5 h-3.5" /> Data Protection & Privacy Standard
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Suspense fallback={<div className="text-xs text-slate-400">Loading preferences...</div>}>
        <UnsubscribeContent />
      </Suspense>
    </div>
  );
}
