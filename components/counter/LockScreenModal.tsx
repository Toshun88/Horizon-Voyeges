'use client';

import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Delete, AlertCircle } from 'lucide-react';

interface LockScreenModalProps {
  isLocked: boolean;
  staffName: string;
  onUnlock: (pin: string) => Promise<{ success: boolean; error?: string }>;
  onSignOut: () => void;
}

export function LockScreenModal({ isLocked, staffName, onUnlock, onSignOut }: LockScreenModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLocked) {
      setPin('');
      setError('');
    }
  }, [isLocked]);

  if (!isLocked) return null;

  const handleKeyPress = (digit: string) => {
    if (pin.length < 4) {
      const next = pin + digit;
      setPin(next);
      if (next.length === 4) {
        submitPin(next);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  const submitPin = async (inputPin: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await onUnlock(inputPin);
      if (!res.success) {
        setError(res.error || 'Incorrect PIN');
        setPin('');
      }
    } catch (e: any) {
      setError(e.message || 'Authentication error');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center border border-slate-200">
        <div className="w-14 h-14 bg-amber-100 rounded-2xl mx-auto flex items-center justify-center text-amber-700 mb-3 shadow-inner">
          <Lock className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">Counter Locked</h2>
        <p className="text-xs text-slate-500 mb-4">{staffName} • Enter 4-Digit Quick PIN</p>

        {/* PIN Dots Display */}
        <div className="flex justify-center gap-3 my-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full border-2 transition ${
                pin.length > i
                  ? 'bg-blue-950 border-blue-950 scale-110'
                  : 'bg-slate-100 border-slate-300'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-red-600 font-medium mb-3">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto my-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={loading}
              onClick={() => handleKeyPress(digit)}
              className="w-16 h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xl font-bold transition active:scale-95 flex items-center justify-center mx-auto"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="w-16 h-14 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition active:scale-95 flex items-center justify-center mx-auto"
          >
            CLR
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleKeyPress('0')}
            className="w-16 h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xl font-bold transition active:scale-95 flex items-center justify-center mx-auto"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="w-16 h-14 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold transition active:scale-95 flex items-center justify-center mx-auto"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
          <button
            type="button"
            onClick={onSignOut}
            className="text-slate-500 hover:text-red-600 transition font-medium"
          >
            Sign Out User
          </button>
          <span className="text-[10px] text-slate-400">Default Staff PIN: 1234</span>
        </div>
      </div>
    </div>
  );
}
