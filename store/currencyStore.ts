import { create } from 'zustand';

interface CurrencyLocaleState {
  currency: 'BDT' | 'USD';
  locale: 'en' | 'bn';
  setCurrency: (c: 'BDT' | 'USD') => void;
  setLocale: (l: 'en' | 'bn') => void;
  toggleCurrency: () => void;
  toggleLocale: () => void;
}

export const useCurrencyStore = create<CurrencyLocaleState>((set) => ({
  currency: 'BDT',
  locale: 'en',
  setCurrency: (currency) => set({ currency }),
  setLocale: (locale) => set({ locale }),
  toggleCurrency: () =>
    set((state) => ({ currency: state.currency === 'BDT' ? 'USD' : 'BDT' })),
  toggleLocale: () =>
    set((state) => ({ locale: state.locale === 'en' ? 'bn' : 'en' })),
}));
