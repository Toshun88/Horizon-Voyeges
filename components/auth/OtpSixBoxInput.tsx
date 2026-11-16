'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface OtpSixBoxInputProps {
  value: string;
  onChange: (code: string) => void;
  onResend?: () => Promise<void> | void;
  initialCooldown?: number;
  disabled?: boolean;
  locale?: 'en' | 'bn';
}

export function OtpSixBoxInput({
  value,
  onChange,
  onResend,
  initialCooldown = 60,
  disabled = false,
  locale = 'en',
}: OtpSixBoxInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [cooldown, setCooldown] = useState(initialCooldown);
  const [resending, setResending] = useState(false);

  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // WebOTP API auto-fill support on mobile browsers where available
  useEffect(() => {
    if (typeof window === 'undefined' || !('OTPCredential' in window)) return;
    const ac = new AbortController();
    (navigator.credentials as any)
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((otp: any) => {
        if (otp?.code && /^\d{6}$/.test(otp.code)) {
          onChange(otp.code);
        }
      })
      .catch(() => {});
    return () => ac.abort();
  }, [onChange]);

  const handleDigitChange = (index: number, rawVal: string) => {
    const clean = rawVal.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      onChange(next.join(''));
      return;
    }

    // Handle multi-digit paste or WebOTP autofill into a single box
    if (clean.length > 1) {
      const sliced = clean.slice(0, 6);
      onChange(sliced);
      const focusIdx = Math.min(5, sliced.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean[0];
    onChange(next.join(''));

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      onChange(pasted);
      const focusIdx = Math.min(5, pasted.length - 1);
      inputRefs.current[focusIdx]?.focus();
    }
  };

  const handleResendClick = async () => {
    if (!onResend || cooldown > 0 || resending) return;
    setResending(true);
    try {
      await onResend();
      setCooldown(60);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        className="grid grid-cols-6 gap-2 sm:gap-2.5"
        role="group"
        aria-label={locale === 'bn' ? '৬-সংখ্যার ওটিপি কোড' : '6-digit verification code'}
      >
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            disabled={disabled}
            value={digit}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            aria-label={`Digit ${idx + 1}`}
            className="w-full h-12 sm:h-13 text-center font-mono text-lg font-extrabold rounded-xl border border-slate-300 bg-white text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-brand-orange transition-all"
          />
        ))}
      </div>

      {onResend && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            {locale === 'bn'
              ? 'কোড পাননি?'
              : "Didn't receive the 6-digit code?"}
          </span>
          {cooldown > 0 ? (
            <span className="font-mono font-bold text-slate-600">
              {locale === 'bn' ? `পুনরায় পাঠান (${cooldown} সে.)` : `Resend in ${cooldown}s`}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResendClick}
              disabled={resending}
              className="font-bold text-brand-teal hover:text-brand-orange flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{locale === 'bn' ? 'কোড পুনরায় পাঠান' : 'Resend OTP'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default OtpSixBoxInput;
