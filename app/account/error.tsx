'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, Home, LogIn } from 'lucide-react';
import Logo from '@/components/ui/Logo';

export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Account Error Boundary]:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-float text-center space-y-5">
        <div className="flex justify-center">
          <Logo size="md" />
        </div>
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-brand-navy">
            Account Access Error
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            আপনার অ্যাকাউন্ট তথ্য লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পৃষ্ঠাটি রিফ্রেশ করুন অথবা পুনরায় লগ ইন করুন।
          </p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => reset()}
            className="flex-1 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry / রিফ্রেশ</span>
          </button>
          <Link
            href="/login?redirect=/account"
            className="flex-1 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In / লগ ইন</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
