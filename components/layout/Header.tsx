'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Plane,
  Building2,
  Palmtree,
  FileCheck,
  Bus,
  Tag,
  PhoneCall,
  Menu,
  X,
  User,
  Globe,
  Coins,
  ChevronDown,
  ShieldCheck,
  Compass,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { useTranslation } from '@/lib/translations';
import { useAuthStore } from '@/store/authStore';
import { APP_CONFIG } from '@/lib/constants';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const pathname = usePathname();
  const { t, locale, currency, toggleLocale, toggleCurrency } = useTranslation();
  const { user, isAuthenticated, logout, hydrateSession } = useAuthStore();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const userDropdownRef = React.useRef<HTMLDivElement>(null);
  const moreDropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
    hydrateSession();
  }, [hydrateSession]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (target?.closest?.('#user-avatar-btn') || target?.closest?.('#header-user-dropdown')) {
        return;
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(target)) {
        setMoreDropdownOpen(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const primaryNavItems = [
    { href: '/flights', label: t('nav.flights'), icon: Plane },
    { href: '/hotels', label: t('nav.hotels'), icon: Building2 },
    { href: '/holidays', label: t('nav.holidays'), icon: Palmtree },
    { href: '/visa', label: t('nav.visa'), icon: FileCheck },
    { href: '/bus-launch', label: t('nav.busLaunch'), icon: Bus },
    { href: '/planner', label: locale === 'bn' ? 'এআই ট্রিপ প্ল্যানার' : 'AI Planner', icon: Sparkles, aiSpecial: true },
    { href: '/offers', label: t('nav.offers'), icon: Tag, highlight: true },
  ];

  const secondaryNavItems = [
    { href: '/destinations', label: t('nav.destinations'), icon: Compass },
    { href: '/blog', label: t('nav.blog'), icon: BookOpen },
    { href: '/contact', label: t('nav.support'), icon: PhoneCall },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all duration-200">
      {/* Top micro-bar for hotline & credentials */}
      <div className="hidden lg:block bg-brand-navy text-slate-200 text-xs py-1.5 px-4">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" />
              <span>Govt. Approved OTA &bull; {APP_CONFIG.civilAviationLicense}</span>
            </span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-300">24/7 Support Hotline: <strong className="text-brand-orange">{APP_CONFIG.hotline}</strong></span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <Link href="/manage-booking" className="hover:text-brand-orange transition-colors">
              {t('nav.manageBooking')}
            </Link>
            <span className="text-slate-400">|</span>
            <Link href="/admin" className="hover:text-brand-orange transition-colors flex items-center gap-1">
              <span>{t('nav.admin')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20 gap-2">
          {/* Logo & Mobile Menu Hamburger */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={onOpenMobileMenu}
              className="xl:hidden p-2 rounded-lg text-brand-navy hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-orange min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <Logo size="md" showTagline />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center gap-0.5 2xl:gap-1">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 2xl:px-3 2xl:py-2 rounded-lg text-xs 2xl:text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-brand-navy bg-slate-100 font-semibold'
                      : 'text-slate-700 hover:text-brand-navy hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${item.highlight ? 'text-brand-orange' : 'text-slate-500'}`} />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {item.highlight && (
                    <span className="bg-brand-orange text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider animate-pulse">
                      Hot
                    </span>
                  )}
                </Link>
              );
            })}

            {/* Direct secondary links on 2xl screens */}
            <div className="hidden 2xl:flex items-center gap-1">
              {secondaryNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-brand-navy bg-slate-100 font-semibold'
                        : 'text-slate-700 hover:text-brand-navy hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Elegant "More" Dropdown on standard xl screens */}
            <div className="relative xl:block 2xl:hidden">
              <button
                type="button"
                onClick={() => setMoreDropdownOpen(!moreDropdownOpen)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  moreDropdownOpen ? 'bg-slate-100 text-brand-navy' : 'text-slate-700 hover:bg-slate-50'
                }`}
                aria-expanded={moreDropdownOpen}
              >
                <span>{locale === 'bn' ? 'আরও' : 'More'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {moreDropdownOpen && (
                <div
                  className="absolute left-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95"
                  onMouseLeave={() => setMoreDropdownOpen(false)}
                >
                  {secondaryNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMoreDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-navy"
                      >
                        <Icon className="w-4 h-4 text-slate-500" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Controls: Currency, Language, Auth */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Currency Switcher (Hidden on narrow mobile, available in mobile drawer) */}
            <button
              onClick={toggleCurrency}
              className="hidden sm:flex compact-btn items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-700 hover:border-brand-orange hover:text-brand-orange transition-all bg-white"
              title="Switch Currency (BDT / USD)"
              aria-label="Switch currency"
            >
              <Coins className="w-3.5 h-3.5 text-brand-orange" />
              <span>{currency}</span>
            </button>

            {/* Language Switcher (Hidden on narrow mobile, available in mobile drawer) */}
            <button
              onClick={toggleLocale}
              className="hidden sm:flex compact-btn items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-700 hover:border-brand-teal hover:text-brand-teal transition-all bg-white"
              title="Switch Language (English / বাংলা)"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5 text-brand-teal" />
              <span>{locale === 'en' ? 'বাংলা' : 'English'}</span>
            </button>

            {/* AI Trip Planner Action Button */}
            <Link
              href="/planner"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-500 via-brand-orange to-orange-500 hover:from-orange-500 hover:to-amber-500 text-brand-navy font-black text-xs shadow-sm transition-all whitespace-nowrap min-h-[38px] group"
              title="Plan my trip with AI"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current text-brand-navy group-hover:rotate-12 transition-transform" />
              <span className="hidden md:inline">{locale === 'bn' ? 'এআই দিয়ে ট্রিপ সাজান' : 'Plan with AI'}</span>
              <span className="md:hidden">AI</span>
            </Link>

            {/* User / Sign In Button */}
            {mounted && isAuthenticated && user ? (
              <div className="relative" ref={userDropdownRef}>
                <button
                  type="button"
                  id="user-avatar-btn"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 pr-2 sm:pr-3 py-1 sm:py-1.5 rounded-full border border-slate-200 hover:border-brand-navy transition-colors bg-slate-50 min-h-[38px] cursor-pointer"
                  aria-expanded={userDropdownOpen}
                >
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-brand-navy text-white flex items-center justify-center font-bold text-xs">
                    {user.name.charAt(0)}
                  </div>
                  <span className="hidden md:inline text-xs font-medium text-brand-navy max-w-[90px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {userDropdownOpen && (
                  <div
                    id="header-user-dropdown"
                    className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-[11px] text-slate-400">
                        {locale === 'bn' ? 'সাইন ইন করা অ্যাকাউন্ট' : 'Signed in as'}
                      </p>
                      <p className="text-sm font-bold text-brand-navy truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email || user.phone}</p>
                    </div>
                    <Link
                      href="/account?tab=bookings"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-navy"
                    >
                      <Plane className="w-3.5 h-3.5 text-brand-orange" />
                      <span>{locale === 'bn' ? 'আমার বুকিংসমূহ' : 'My Bookings'}</span>
                    </Link>
                    <Link
                      href="/account?tab=trips"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-navy"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{locale === 'bn' ? 'আমার এআই ট্রিপসমূহ' : 'My AI Trips'}</span>
                    </Link>
                    <Link
                      href="/account?tab=travelers"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-navy"
                    >
                      <User className="w-3.5 h-3.5 text-brand-teal" />
                      <span>{locale === 'bn' ? 'সংরক্ষিত যাত্রীগণ' : 'Saved Travelers'}</span>
                    </Link>
                    <Link
                      href="/account?tab=wishlist"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-navy"
                    >
                      <Tag className="w-3.5 h-3.5 text-rose-500" />
                      <span>{locale === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}</span>
                    </Link>
                    <Link
                      href="/account?tab=profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-navy"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{locale === 'bn' ? 'প্রোফাইল ও নিরাপত্তা' : 'Profile & Security'}</span>
                    </Link>
                    {(user.role === 'ADMIN' || user.role === 'STAFF') && (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-brand-orange hover:bg-slate-50"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Admin Portal</span>
                      </Link>
                    )}
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <button
                        type="button"
                        id="header-logout-btn"
                        onClick={async (e) => {
                          e.preventDefault();
                          await logout();
                          window.location.href = '/login?notice=logged_out';
                        }}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{locale === 'bn' ? 'লগ আউট' : 'Log out'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-brand-navy text-white hover:bg-brand-navy-light text-xs sm:text-sm font-semibold shadow-sm transition-all whitespace-nowrap min-h-[40px] shrink-0"
              >
                <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">{locale === 'bn' ? 'লগ ইন / সাইন আপ' : 'Log in / Sign up'}</span>
                <span className="sm:hidden">{locale === 'bn' ? 'লগ ইন' : 'Log in'}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
