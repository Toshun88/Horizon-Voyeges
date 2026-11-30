'use client';

import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Share2, ShieldCheck, Trash2, AlertCircle, LogIn } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface ShareModalProps {
  tripId: string;
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated?: boolean;
  onRequireLogin?: () => void;
  onEnsureSaved?: () => Promise<string | null>;
}

export function ShareModal({
  tripId,
  isOpen,
  onClose,
  isAuthenticated = false,
  onRequireLogin,
  onEnsureSaved,
}: ShareModalProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [activeTripId, setActiveTripId] = useState<string>(tripId);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setActiveTripId(tripId);
    setErrorMsg(null);
  }, [tripId, isOpen]);

  const handleCreateShareLink = async () => {
    setErrorMsg(null);

    if (!isAuthenticated) {
      if (onRequireLogin) {
        onRequireLogin();
      } else {
        setErrorMsg(isBn ? 'শেয়ার লিঙ্ক তৈরি করতে লগইন করুন।' : 'Please log in to create a share link.');
      }
      return;
    }

    setLoading(true);
    try {
      let targetId = activeTripId;

      // Auto-save unsaved preview plans before generating a share token
      if ((!targetId || targetId.startsWith('trip-')) && onEnsureSaved) {
        const savedId = await onEnsureSaved();
        if (!savedId) {
          setErrorMsg(
            isBn
              ? 'শেয়ার করার আগে ট্রিপটি সেভ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Could not save your trip before sharing. Please try again.'
          );
          return;
        }
        targetId = savedId;
        setActiveTripId(savedId);
      }

      const res = await fetch(`/api/trips/${targetId}/share`, { method: 'POST' });
      const json = await res.json();
      if (json.success && json.shareUrl) {
        const fullUrl = `${window.location.origin}${json.shareUrl}`;
        setShareUrl(fullUrl);
      } else if (res.status === 401) {
        setErrorMsg(isBn ? 'অনুগ্রহ করে পুনরায় লগইন করুন।' : 'Please log in to share this trip.');
      } else {
        setErrorMsg(json.error || 'Could not generate a share link right now.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while creating share link.');
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/trips/${activeTripId}/share`, { method: 'DELETE' });
      if (res.ok) {
        setShareUrl(null);
      } else {
        setErrorMsg('Could not revoke link.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while revoking link.');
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
              {isBn ? 'গ্রুপ প্ল্যান শেয়ার করুন' : 'Share Group Tour Plan'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close share dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {isBn
            ? 'একটি প্রাইভেট লিঙ্ক তৈরি করুন যাতে আপনার পরিবার বা বন্ধুরা আপনার ট্রিপ প্ল্যান দেখতে পারেন (শুধুমাত্র দেখার জন্য)।'
            : 'Create a private, read-only link so friends or family can view your trip plan. You can disable it anytime.'}
        </p>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!isAuthenticated ? (
          <button
            onClick={handleCreateShareLink}
            className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{isBn ? 'সেভ ও শেয়ার করতে লগইন করুন' : 'Sign In to Save & Share Trip'}</span>
          </button>
        ) : !shareUrl ? (
          <button
            onClick={handleCreateShareLink}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {loading
              ? isBn
                ? 'ট্রিপ সেভ ও লিঙ্ক তৈরি হচ্ছে...'
                : 'Saving & Creating Link...'
              : isBn
              ? 'শেয়ার লিঙ্ক তৈরি করুন'
              : 'Create Private Share Link'}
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
                <span>{copied ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>{isBn ? '৩০ দিন কার্যকর থাকবে' : 'Valid for 30 days'}</span>
              </span>
              <button
                onClick={handleRevoke}
                className="text-[11px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isBn ? 'লিঙ্ক বাতিল করুন' : 'Disable Link'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ShareModal;
