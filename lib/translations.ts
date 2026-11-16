'use client';

import { useCurrencyStore } from '@/store/currencyStore';
import en from '@/messages/en.json';
import bn from '@/messages/bn.json';

const dictionaries = {
  en,
  bn,
};

export function useTranslation() {
  const { locale, currency, toggleLocale, toggleCurrency, setLocale, setCurrency } = useCurrencyStore();

  const dict = dictionaries[locale] || dictionaries.en;

  const t = (path: string, fallback?: string): string => {
    const keys = path.split('.');
    let current: any = dict;
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        // Fallback to English
        let enCurrent: any = dictionaries.en;
        for (const k of keys) {
          if (enCurrent && typeof enCurrent === 'object' && k in enCurrent) {
            enCurrent = enCurrent[k];
          } else {
            return fallback || path;
          }
        }
        return enCurrent || fallback || path;
      }
    }
    return typeof current === 'string' ? current : fallback || path;
  };

  return {
    t,
    locale,
    currency,
    toggleLocale,
    toggleCurrency,
    setLocale,
    setCurrency,
  };
}
