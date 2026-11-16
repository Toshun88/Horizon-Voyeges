import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { APP_CONFIG } from './constants';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(
  amountInBdt: number,
  currency: 'BDT' | 'USD' = 'BDT',
  locale: 'en' | 'bn' = 'en'
): string {
  if (currency === 'USD') {
    const usdAmount = Math.ceil(amountInBdt / APP_CONFIG.bdtToUsdRate);
    if (locale === 'bn') {
      return `$ ${toBengaliNumerals(usdAmount)}`;
    }
    return `$ ${usdAmount.toLocaleString('en-US')}`;
  }

  // BDT
  if (locale === 'bn') {
    return `৳ ${toBengaliNumerals(amountInBdt)}`;
  }
  return `৳ ${amountInBdt.toLocaleString('en-BD')}`;
}

export function toBengaliNumerals(num: number | string): string {
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num
    .toString()
    .replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)]);
}

export function formatDuration(minutes: number, locale: 'en' | 'bn' = 'en'): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === 'bn') {
    if (h === 0) return `${toBengaliNumerals(m)} মি.`;
    return `${toBengaliNumerals(h)} ঘণ্টা ${toBengaliNumerals(m)} মি.`;
  }
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function generatePnr(): string {
  const prefix = 'HV';
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${result}`;
}
