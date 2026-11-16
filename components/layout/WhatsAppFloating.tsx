'use client';

import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';

export function WhatsAppFloating() {
  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-8 right-3.5 sm:right-4 z-40 flex flex-col items-end gap-2.5">
      {/* Mobile Click-to-call Button */}
      <a
        href={`tel:${APP_CONFIG.hotline.replace(/\s+/g, '')}`}
        className="sm:hidden w-11 h-11 rounded-full bg-brand-navy text-white shadow-lg flex items-center justify-center hover:scale-110 transition-transform active:scale-95"
        aria-label="Call 24/7 Hotline"
        title="Call 24/7 Hotline"
      >
        <Phone className="w-5 h-5 text-brand-orange animate-pulse" />
      </a>

      {/* WhatsApp Button - Direct to +8801675360022 */}
      <a
        href={APP_CONFIG.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-2 pl-3 pr-3.5 sm:pr-4 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
        aria-label="Chat on WhatsApp (+8801675360022)"
        title="Chat on WhatsApp: +8801675360022"
      >
        <MessageCircle className="w-6 h-6 fill-current text-white" />
        <span className="text-xs font-bold tracking-wide">
          <span className="hidden sm:inline">24/7 WhatsApp</span>
          <span className="sm:hidden">Chat</span>
        </span>
      </a>
    </div>
  );
}

export default WhatsAppFloating;
