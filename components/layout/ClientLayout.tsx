'use client';

import React, { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import Header from './Header';
import Footer from './Footer';
import MobileBottomNav from './MobileBottomNav';
import { useAuthStore, UserProfile } from '@/store/authStore';
import { AlertCircle, Clock } from 'lucide-react';

// Dynamically load below-fold and non-critical interactive components
const MobileDrawer = dynamic(() => import('./MobileDrawer'), { ssr: false });
const WhatsAppFloating = dynamic(() => import('./WhatsAppFloating'), { ssr: false });
const CookieConsent = dynamic(() => import('./CookieConsent'), { ssr: false });
const BackToTop = dynamic(() => import('./BackToTop'), { ssr: false });

interface ClientLayoutProps {
  children: React.ReactNode;
  initialUser?: UserProfile | null;
  initialUnlinkedCount?: number;
}

export function ClientLayout({
  children,
  initialUser = null,
  initialUnlinkedCount = 0,
}: ClientLayoutProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { inactivityWarning, dismissInactivityWarning } = useAuthStore();

  // Initialize store immediately on first client render to eliminate any header/auth flicker
  const initialized = useRef(false);
  if (!initialized.current) {
    if (initialUser) {
      useAuthStore.getState().initializeUser(initialUser, initialUnlinkedCount);
    }
    initialized.current = true;
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* 28-Minute Inactivity Warning Banner */}
      {inactivityWarning && (
        <div
          role="alert"
          className="fixed top-0 inset-x-0 z-[100] bg-amber-500 text-brand-navy px-4 py-2.5 shadow-lg flex items-center justify-between text-xs font-bold animate-in slide-in-from-top duration-200"
        >
          <div className="flex items-center gap-2 max-w-4xl mx-auto">
            <Clock className="w-4 h-4 animate-pulse text-brand-navy" />
            <span>
              Inactivity Notice: You have been inactive. For your account security, you will be automatically signed out in 2 minutes.
            </span>
          </div>
          <button
            onClick={dismissInactivityWarning}
            className="px-3 py-1 bg-brand-navy text-white rounded-lg hover:bg-brand-navy-light text-xs font-extrabold shadow-sm shrink-0"
          >
            Stay Signed In
          </button>
        </div>
      )}

      <Header onOpenMobileMenu={() => setMobileDrawerOpen(true)} />
      {mobileDrawerOpen && (
        <MobileDrawer isOpen={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)} />
      )}

      <main className="flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        {children}
      </main>

      <Footer />
      <MobileBottomNav />
      <WhatsAppFloating />
      <CookieConsent />
      <BackToTop />
    </div>
  );
}

export default ClientLayout;
