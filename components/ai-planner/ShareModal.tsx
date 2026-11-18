'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Share2, ShieldCheck, Trash2 } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface ShareModalProps {
  tripId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ShareModal({ tripId, isOpen, onClose }: ShareModalProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCreateShareLink = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/share`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        const fullUrl = `${window.location.origin}${json.shareUrl}`;
        setShareUrl(fullUrl);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    try {
      await fetch(`/api/trips/${tripId}/share`, { method: 'DELETE' });
      setShareUrl(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopy = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-brand-teal" />
            <h3 className="font-extrabold text-base text-brand-navy">
              {isBn ? 'প্রাইভেট ট্রিপ শেয়ার করুন' : 'Private Share Link'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {isBn
            ? 'একটি গোপন লিঙ্ক তৈরি করুন যা দিয়ে আপনার বন্ধু বা পরিবার শুধুমাত্র পড়ার অধিকার সহ (Read-Only) এই ভ্রমণ পরিকল্পনা দেখতে পাবে।'
            : 'Generate a secure, revocable link. Anyone with this link can view a clean read-only view of your itinerary.'}
        </p>

        {!shareUrl ? (
          <button
            onClick={handleCreateShareLink}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (isBn ? 'লিঙ্ক তৈরি হচ্ছে...' : 'Generating Link...') : (isBn ? 'শেয়ার লিঙ্ক তৈরি করুন' : 'Generate Secret Share Link')}
          </button>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="bg-transparent text-xs text-slate-700 flex-1 focus:outline-none truncate"
              />
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Expires in 30 days</span>
              </span>
              <button
                onClick={handleRevoke}
                className="text-[11px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Revoke Link</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ShareModal;
