import prisma from '@/lib/prisma';

export interface ExchangeRatesData {
  baseCurrency: string;
  rates: Record<string, number>; // BDT per 1 unit of foreign currency
  lastUpdated: string;
  source: string;
}

// Default fallback rates in case API is unreachable on fresh boot
const FALLBACK_BDT_RATES: Record<string, number> = {
  USD: 121.5,
  EUR: 131.2,
  GBP: 153.8,
  AED: 33.1,
  SAR: 32.4,
  THB: 3.52,
  MYR: 27.6,
  SGD: 90.8,
  INR: 1.45,
  CAD: 89.2,
};

let inMemoryCache: ExchangeRatesData | null = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour cache

export class ExchangeRateService {
  /**
   * Fetch current exchange rates with in-memory TTL caching and DB persistence
   */
  static async getExchangeRates(): Promise<ExchangeRatesData> {
    const now = Date.now();
    if (inMemoryCache && now < cacheExpiresAt) {
      return inMemoryCache;
    }

    try {
      // 1. Try fetching from free-tier live open exchange rate API
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        next: { revalidate: 3600 },
      });

      if (res.ok) {
        const data = await res.json();
        const bdtPerUsd = data.rates?.BDT || 121.5;

        // Calculate BDT rate for target currencies
        const calculatedBdtRates: Record<string, number> = {};
        for (const [curr, fallback] of Object.entries(FALLBACK_BDT_RATES)) {
          if (curr === 'USD') {
            calculatedBdtRates[curr] = Math.round(bdtPerUsd * 100) / 100;
          } else if (data.rates?.[curr]) {
            // USD/Curr -> BDT/Curr = (BDT/USD) / (Curr/USD)
            calculatedBdtRates[curr] = Math.round((bdtPerUsd / data.rates[curr]) * 100) / 100;
          } else {
            calculatedBdtRates[curr] = fallback;
          }
        }

        // Persist to database
        const updatePromises = Object.entries(calculatedBdtRates).map(([target, bdtRate]) =>
          prisma.exchangeRate.upsert({
            where: { targetCurrency: target },
            create: {
              baseCurrency: 'BDT',
              targetCurrency: target,
              rate: 1 / bdtRate,
              bdtRate,
              provider: 'open.er-api.com (Live Public Feed)',
              fetchedAt: new Date(),
            },
            update: {
              rate: 1 / bdtRate,
              bdtRate,
              provider: 'open.er-api.com (Live Public Feed)',
              fetchedAt: new Date(),
            },
          })
        );
        await Promise.all(updatePromises);

        inMemoryCache = {
          baseCurrency: 'BDT',
          rates: calculatedBdtRates,
          lastUpdated: new Date().toISOString(),
          source: 'open.er-api.com (Live Public Feed)',
        };
        cacheExpiresAt = now + CACHE_TTL_MS;

        return inMemoryCache;
      }
    } catch (err: any) {
      console.warn('[ExchangeRateService] Live fetch failed, reading from database fallback:', err.message);
    }

    // 2. Read from database if network request failed
    try {
      const storedRates = await prisma.exchangeRate.findMany();
      if (storedRates.length > 0) {
        const ratesMap: Record<string, number> = {};
        let latestFetched = storedRates[0].fetchedAt;

        for (const item of storedRates) {
          ratesMap[item.targetCurrency] = item.bdtRate;
          if (item.fetchedAt > latestFetched) latestFetched = item.fetchedAt;
        }

        inMemoryCache = {
          baseCurrency: 'BDT',
          rates: ratesMap,
          lastUpdated: latestFetched.toISOString(),
          source: 'Database Cached Fallback (Bangladesh Bank Reference)',
        };
        cacheExpiresAt = now + 15 * 60 * 1000; // 15 mins cache
        return inMemoryCache;
      }
    } catch (e) {
      // ignore
    }

    // 3. Ultimate deterministic fallback
    inMemoryCache = {
      baseCurrency: 'BDT',
      rates: FALLBACK_BDT_RATES,
      lastUpdated: new Date().toISOString(),
      source: 'Static Reference Fallback',
    };
    cacheExpiresAt = now + 10 * 60 * 1000;
    return inMemoryCache;
  }

  /**
   * Convert an amount between two currencies
   */
  static async convert(amount: number, from: string, to: string): Promise<number> {
    if (from === to) return amount;
    const { rates } = await this.getExchangeRates();

    let amountInBdt = amount;
    if (from !== 'BDT') {
      const bdtRate = rates[from] || FALLBACK_BDT_RATES[from] || 1;
      amountInBdt = amount * bdtRate;
    }

    if (to === 'BDT') return Math.round(amountInBdt);

    const targetBdtRate = rates[to] || FALLBACK_BDT_RATES[to] || 1;
    return Math.round((amountInBdt / targetBdtRate) * 100) / 100;
  }
}
