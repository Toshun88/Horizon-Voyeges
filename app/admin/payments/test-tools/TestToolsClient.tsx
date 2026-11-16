'use client';

import React, { useState } from 'react';
import {
  Wrench,
  ShieldCheck,
  CreditCard,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  Play,
  Loader2,
} from 'lucide-react';

export function TestToolsClient({ envConfig }: { envConfig: any }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testTranId, setTestTranId] = useState(`TEST-TRX-${Date.now().toString().slice(-6)}`);
  const [testAmount, setTestAmount] = useState('2500');
  const [simulating, setSimulating] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSimulateIpn = async () => {
    setSimulating(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/payments/status?tran_id=' + encodeURIComponent(testTranId));
      const data = await res.json();
      setTestResult(data);
    } catch (e: any) {
      setTestResult({ error: e.message });
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 mb-2">
          <Wrench className="w-3.5 h-3.5 text-amber-700" />
          <span>Development & QA Testing Mode</span>
        </div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight">
          SSLCommerz Payment Gateway QA Tools
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Sandbox credential inspection, test card registry, and gateway session diagnostics.
        </p>
      </div>

      {/* Environment & Credentials Box */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 text-sm flex items-center justify-between">
          <span>Active Gateway Configuration</span>
          <span className="text-xs font-mono font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
            {envConfig.SSLCOMMERZ_IS_LIVE ? 'PRODUCTION LIVE' : 'SANDBOX TEST MODE'}
          </span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Store ID</span>
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-slate-800">{envConfig.SSLCOMMERZ_STORE_ID}</span>
              <button
                onClick={() => copyToClipboard(envConfig.SSLCOMMERZ_STORE_ID, 'store_id')}
                className="text-slate-400 hover:text-slate-700"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Store Password</span>
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-slate-800">
                {envConfig.SSLCOMMERZ_STORE_PASSWORD ? '••••••••••••••••' : '(Not configured)'}
              </span>
              <button
                onClick={() => copyToClipboard(envConfig.SSLCOMMERZ_STORE_PASSWORD, 'store_pw')}
                className="text-slate-400 hover:text-slate-700"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Gateway Endpoint</span>
            <div className="font-mono text-slate-700 truncate">
              {envConfig.SSLCOMMERZ_IS_LIVE
                ? 'https://securepay.sslcommerz.com'
                : 'https://sandbox.sslcommerz.com'}
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Base App Callback URL</span>
            <div className="font-mono text-slate-700 truncate">{envConfig.APP_BASE_URL}</div>
          </div>
        </div>
      </div>

      {/* Official Sandbox Test Credentials Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 text-sm">
          Official SSLCommerz Sandbox Test Instruments
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Cards */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-blue-600" />
              <span>Test Credit & Debit Cards</span>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs overflow-hidden">
              <div className="p-2.5 bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">VISA Test Card</span>
                  <div className="font-mono text-slate-600">4111 1111 1111 1111</div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>Exp: 12/28</div>
                  <div>CVV: 888</div>
                </div>
              </div>

              <div className="p-2.5 bg-white flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">Mastercard Test</span>
                  <div className="font-mono text-slate-600">5123 4567 8901 2345</div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>Exp: 10/27</div>
                  <div>CVV: 777</div>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">AMEX Test</span>
                  <div className="font-mono text-slate-600">3782 8224 6310 005</div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>Exp: Any Future</div>
                  <div>CVV: 9999</div>
                </div>
              </div>
            </div>
          </div>

          {/* MFS */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#D12053]" />
              <span>Mobile Financial Services (MFS)</span>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs overflow-hidden">
              <div className="p-2.5 bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#D12053]">bKash Sandbox</span>
                  <div className="font-mono text-slate-600">01770618575</div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>OTP: 123456</div>
                  <div>PIN: 12121</div>
                </div>
              </div>

              <div className="p-2.5 bg-white flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#E84D0E]">Nagad Sandbox</span>
                  <div className="font-mono text-slate-600">01770618576</div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>OTP: 123456</div>
                  <div>PIN: 12345</div>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#8C3494]">Rocket (DBBL)</span>
                  <div className="font-mono text-slate-600">01770618577-8</div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>PIN: 1234</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
