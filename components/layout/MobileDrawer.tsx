'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  X,
  Plane,
  Building2,
  Palmtree,
  FileCheck,
  Bus,
  Tag,
  Compass,
  BookOpen,
  PhoneCall,
  User,
  ShieldCheck,
  Globe,
  Coins,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { useTranslation } from '@/lib/translations';
import { useAuthStore } from '@/store/authStore';
import { APP_CONFIG } from '@/lib/constants';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
  const pathname = usePathname();
  const { t, locale, currency, toggleLocale, toggleCurrency } = useTranslation();
  const { user, isAuthenticated, logout } = useAuthStore();

  if (!isOpen) return null;

  const links = [
    { href: '/flights', label: t('nav.flights'), icon: Plane },
    { href: '/hotels', label: t('nav.hotels'), icon: Building2 },
    { href: '/holidays', label: t('nav.holidays'), icon: Palmtree },
    { href: '/visa', label: t('nav.visa'), icon: FileCheck },
    { href: '/bus-launch', label: t('nav.busLaunch'), icon: Bus },
    { href: '/offers', label: t('nav.offers'), icon: Tag, badge: 'Deals' },
    { href: '/destinations', label: t('nav.destinations'), icon: Compass },
    { href: '/blog', label: t('nav.blog'), icon: BookOpen },
    { href: '/corporate', label: 'Corporate Travel', icon: ShieldCheck },
    { href: '/contact', label: t('nav.support'), icon: PhoneCall },
  ];

  return (
    <div className="fixed inset-0 z-50 flex xl:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="relative w-[85vw] max-w-xs sm:max-w-sm bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto pt-safe pb-safe">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <Logo size="sm" />
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-slate-200 text-slate-600 transition-colors flex items-center justify-center"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 border-b border-slate-100 bg-brand-navy text-white">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-orange text-white flex items-center justify-center font-bold text-sm">
                {user.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold truncate">{user.name}</p>
                <p className="text-xs text-slate-300 truncate">{user.email}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold">Welcome to Horizon</p>
                <p className="text-xs text-slate-300">Sign in to view bookings & offers</p>
              </div>
              <Link
                href="/login"
                onClick={onClose}
                className="px-3 py-1.5 bg-brand-orange text-white rounded-lg text-xs font-semibold"
              >
                Sign In
              </Link>
            </div>
          )}
        </div>

        {/* Language & Currency Quick Bar */}
        <div className="flex items-center border-b border-slate-100 p-3 bg-slate-50 gap-2">
          <button
            onClick={toggleLocale}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-brand-teal"
          >
            <Globe className="w-3.5 h-3.5 text-brand-teal" />
            <span>{locale === 'en' ? 'বাংলা' : 'English'}</span>
          </button>
          <button
            onClick={toggleCurrency}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-brand-orange"
          >
            <Coins className="w-3.5 h-3.5 text-brand-orange" />
            <span>{currency}</span>
          </button>
        </div>

        {/* Links Navigation */}
        <div className="flex-1 px-3 py-4 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-navy text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-brand-navy'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-brand-orange' : 'text-slate-500'}`} />
                  <span>{link.label}</span>
                </div>
                {link.badge ? (
                  <span className="text-[10px] bg-brand-orange text-white font-bold px-1.5 py-0.5 rounded-full">
                    {link.badge}
                  </span>
                ) : (
                  <ChevronRight className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                )}
              </Link>
            );
          })}
        </div>

        {/* Footer info in drawer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-500 space-y-2">
          <p className="font-semibold text-slate-700">24/7 Hotline: {APP_CONFIG.hotline}</p>
          <div className="flex items-center justify-between pt-1">
            <Link href="/manage-booking" onClick={onClose} className="text-brand-teal font-medium">
              Manage Booking
            </Link>
            <Link href="/account" onClick={onClose} className="text-slate-600 hover:text-brand-orange font-medium">
              My Account
            </Link>
          </div>
          {isAuthenticated && (
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              className="flex items-center gap-2 text-rose-600 font-semibold text-xs pt-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default MobileDrawer;
