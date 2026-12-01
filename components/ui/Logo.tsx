'use client';

import React from 'react';
import Link from 'next/link';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function Logo({ variant = 'dark', size = 'md', showTagline = false }: LogoProps) {
  const isLight = variant === 'light';

  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8 sm:w-9 sm:h-9',
    lg: 'w-11 h-11 sm:w-12 sm:h-12',
  };

  const textSizes = {
    sm: 'text-xs sm:text-base',
    md: 'text-[13px] min-[420px]:text-sm sm:text-base md:text-xl',
    lg: 'text-lg sm:text-2xl',
  };

  return (
    <Link href="/" className="inline-flex items-center gap-1.5 sm:gap-2.5 group select-none shrink-0 min-w-0">
      <div className={`relative ${iconSizes[size]} flex-shrink-0 transition-transform duration-300 group-hover:scale-105`}>
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
          {/* Outer circle / Compass ring */}
          <circle cx="24" cy="24" r="22" stroke={isLight ? '#F5A623' : '#0B2545'} strokeWidth="2.5" strokeOpacity="0.3" strokeDasharray="4 2" />
          
          {/* Horizon curved arc */}
          <path
            d="M 6 28 C 14 18, 34 18, 42 28"
            stroke="#14B8A6"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          
          {/* Sun / Rising Horizon orb */}
          <circle cx="24" cy="20" r="6" fill="#F5A623" />
          
          {/* Soaring Flight silhouette */}
          <path
            d="M 12 34 Q 24 22 38 12 L 35 17 L 38 12 L 33 13 Q 22 24 12 34 Z"
            fill={isLight ? '#FFFFFF' : '#0B2545'}
          />
          <path
            d="M 38 12 L 32 10 L 35 13 Z"
            fill="#F5A623"
          />
        </svg>
      </div>

      <div className="flex flex-col min-w-0">
        <div className="flex items-center tracking-tight leading-none whitespace-nowrap">
          <span className={`font-extrabold ${textSizes[size]} ${isLight ? 'text-white' : 'text-[#0B2545]'}`}>
            HORIZON
          </span>
          <span className={`font-semibold ml-1 sm:ml-1.5 ${textSizes[size]} text-[#F5A623] hidden min-[360px]:inline`}>
            VOYAGES
          </span>
        </div>
        {showTagline && (
          <span className={`hidden sm:block text-[10px] uppercase tracking-widest mt-0.5 font-medium ${isLight ? 'text-slate-300' : 'text-[#64748B]'}`}>
            Premium Bangladesh OTA
          </span>
        )}
      </div>
    </Link>
  );
}

export default Logo;
