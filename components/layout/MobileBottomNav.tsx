'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Plane, Building2, Briefcase, User } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  const items = [
    { href: '/', label: 'Home', labelBn: 'হোম', icon: Home, exact: true },
    { href: '/flights', label: 'Flights', labelBn: 'ফ্লাইট', icon: Plane },
    { href: '/hotels', label: 'Hotels', labelBn: 'হোটেল', icon: Building2 },
    { href: '/account/bookings', label: 'Trips', labelBn: 'ট্রিপস', icon: Briefcase },
    { href: '/account', label: 'Account', labelBn: 'একাউন্ট', icon: User },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <div className="grid grid-cols-5 items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/' || pathname === ''
              : item.href === '/account'
              ? pathname === '/account'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 transition-colors ${
                isActive ? 'text-brand-orange' : 'text-slate-500 hover:text-brand-navy'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-[1.75px]'}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-orange" />
                )}
              </div>
              <span className={`text-[10px] mt-1 font-medium ${isActive ? 'font-bold' : ''}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default MobileBottomNav;
