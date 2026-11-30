/**
 * lib/payments/channelsConfig.ts
 * Typed Configuration of Payment Channels supported by SSLCommerz
 * Controls channel availability on checkout, fees, preselection codes, and EMI rules.
 */

export type PaymentChannelGroup =
  | 'MOBILE_BANKING'
  | 'CARDS'
  | 'INTERNET_BANKING'
  | 'EMI'
  | 'GATEWAY_DIRECT';

export interface PaymentChannelConfig {
  id: string;
  sslCode: string; // Used in SSLCommerz multi_card_name parameter for direct channel routing
  group: PaymentChannelGroup;
  name: string;
  nameBn: string;
  description: string;
  descriptionBn: string;
  icon: string;
  feePercent: number; // e.g. 1.5%
  fixedFeeBDT: number;
  minAmountBDT: number;
  maxAmountBDT: number;
  emiAvailable?: boolean;
  emiMinAmountBDT?: number;
  emiTenuresMonths?: number[];
  badgeText?: string;
  badgeTextBn?: string;
}

export const ALL_PAYMENT_CHANNELS: Record<string, PaymentChannelConfig> = {
  // Mobile Financial Services (MFS)
  bkash: {
    id: 'bkash',
    sslCode: 'bkash',
    group: 'MOBILE_BANKING',
    name: 'bKash',
    nameBn: 'বিকাশ',
    description: 'Instant mobile payment via bKash wallet',
    descriptionBn: 'বিকাশ ওয়ালেটের মাধ্যমে তাত্ক্ষণিক পেমেন্ট',
    icon: 'bkash',
    feePercent: 0.5,
    fixedFeeBDT: 0,
    minAmountBDT: 10,
    maxAmountBDT: 50000,
    badgeText: 'Most Popular in BD',
    badgeTextBn: 'বাংলাদেশে সর্বাধিক জনপ্রিয়',
  },
  nagad: {
    id: 'nagad',
    sslCode: 'nagad',
    group: 'MOBILE_BANKING',
    name: 'Nagad',
    nameBn: 'নগদ',
    description: 'Direct payment via Postal Department Nagad wallet',
    descriptionBn: 'ডাক বিভাগের ডিজিটাল লেনদেন নগদ',
    icon: 'nagad',
    feePercent: 0.4,
    fixedFeeBDT: 0,
    minAmountBDT: 10,
    maxAmountBDT: 50000,
  },
  rocket: {
    id: 'rocket',
    sslCode: 'dbblmobilebanking',
    group: 'MOBILE_BANKING',
    name: 'Rocket (DBBL)',
    nameBn: 'রকেট (ডাচ-বাংলা)',
    description: 'DBBL Rocket mobile banking wallet',
    descriptionBn: 'ডাচ-বাংলা ব্যাংক রকেট মোবাইল ওয়ালেট',
    icon: 'rocket',
    feePercent: 0.5,
    fixedFeeBDT: 0,
    minAmountBDT: 10,
    maxAmountBDT: 50000,
  },
  upay: {
    id: 'upay',
    sslCode: 'upay',
    group: 'MOBILE_BANKING',
    name: 'Upay (UCB)',
    nameBn: 'উপায় (ইউসিবি)',
    description: 'UCB Upay digital wallet payment',
    descriptionBn: 'ইউনাইটেড কমার্শিয়াল ব্যাংক উপায় ওয়ালেট',
    icon: 'upay',
    feePercent: 0.4,
    fixedFeeBDT: 0,
    minAmountBDT: 10,
    maxAmountBDT: 50000,
  },

  // Credit / Debit Cards
  visa: {
    id: 'visa',
    sslCode: 'visa',
    group: 'CARDS',
    name: 'VISA Card',
    nameBn: 'ভিসা কার্ড',
    description: 'Debit or Credit card issued by any local or international bank',
    descriptionBn: 'দেশি বা আন্তর্জাতিক যেকোনো ব্যাংকের ভিসা কার্ড',
    icon: 'visa',
    feePercent: 0.8,
    fixedFeeBDT: 0,
    minAmountBDT: 50,
    maxAmountBDT: 1000000,
  },
  mastercard: {
    id: 'mastercard',
    sslCode: 'master',
    group: 'CARDS',
    name: 'Mastercard',
    nameBn: 'মাস্টারকার্ড',
    description: 'Mastercard Debit & Credit cards with 3D Secure OTP',
    descriptionBn: 'থ্রি-ডি সিকিউর ওটিপি সহ মাস্টারকার্ড',
    icon: 'mastercard',
    feePercent: 0.8,
    fixedFeeBDT: 0,
    minAmountBDT: 50,
    maxAmountBDT: 1000000,
  },
  amex: {
    id: 'amex',
    sslCode: 'amex',
    group: 'CARDS',
    name: 'American Express (AMEX)',
    nameBn: 'আমেরিকান এক্সপ্রেস (অ্যামেক্স)',
    description: 'City Bank AMEX cards with Membership Rewards points',
    descriptionBn: 'সিটি ব্যাংক অ্যামেক্স কার্ড ও রিওয়ার্ড পয়েন্ট',
    icon: 'amex',
    feePercent: 1.0,
    fixedFeeBDT: 0,
    minAmountBDT: 100,
    maxAmountBDT: 1000000,
  },
  nexus: {
    id: 'nexus',
    sslCode: 'dbblnexus',
    group: 'CARDS',
    name: 'DBBL Nexus / UnionPay',
    nameBn: 'ডাচ-বাংলা নেক্সাস / ইউনিয়নপে',
    description: 'Dutch-Bangla Bank Nexus Debit Card & UnionPay',
    descriptionBn: 'ডাচ-বাংলা নেক্সাস ডেবিট কার্ড ও ইউনিয়নপে',
    icon: 'nexus',
    feePercent: 0.5,
    fixedFeeBDT: 0,
    minAmountBDT: 50,
    maxAmountBDT: 300000,
  },

  // Internet Banking
  internet_banking: {
    id: 'internet_banking',
    sslCode: 'internetbank',
    group: 'INTERNET_BANKING',
    name: 'Internet Banking',
    nameBn: 'ইন্টারনেট ব্যাংকিং',
    description: 'City Touch, Islami Bank, AB Direct, Bank Asia Net Banking',
    descriptionBn: 'সিটি টাচ, ইসলামী ব্যাংক, এবি ডিরেক্ট, ব্যাংক এশিয়া',
    icon: 'bank',
    feePercent: 0.8,
    fixedFeeBDT: 0,
    minAmountBDT: 100,
    maxAmountBDT: 500000,
  },

  // Equated Monthly Installment (EMI)
  emi: {
    id: 'emi',
    sslCode: 'master,visa,amex',
    group: 'EMI',
    name: '0% EMI Installment',
    nameBn: '০% ইএমআই কিস্তি',
    description: '3, 6, 9 or 12 months equal installments for bookings ৳5,000+',
    descriptionBn: '৳৫,০০০+ বুকিংয়ের জন্য ৩, ৬, ৯ বা ১২ মাসের কিস্তি সুবিধা',
    icon: 'calendar',
    feePercent: 0,
    fixedFeeBDT: 0,
    minAmountBDT: 5000,
    maxAmountBDT: 500000,
    emiAvailable: true,
    emiMinAmountBDT: 5000,
    emiTenuresMonths: [3, 6, 9, 12],
    badgeText: '0% Interest available',
    badgeTextBn: '০% সুদে কিস্তি সুবিধা',
  },

  // Gateway Default Direct Page
  sslcommerz: {
    id: 'sslcommerz',
    sslCode: '', // All channels
    group: 'GATEWAY_DIRECT',
    name: 'SSLCommerz Gateway (All Methods)',
    nameBn: 'এসএসএলকমার্স গেটওয়ে (সকল মাধ্যম)',
    description: 'Pay via SSLCommerz secure checkout with 30+ payment options',
    descriptionBn: '৩০+ ব্যাংক ও ওয়ালেট সহ এসএসএলকমার্স সরাসরি গেটওয়ে',
    icon: 'shield',
    feePercent: 0.5,
    fixedFeeBDT: 0,
    minAmountBDT: 10,
    maxAmountBDT: 1000000,
  },
};

/**
 * Returns list of active payment channels according to environment and config.
 */
export function getEnabledPaymentChannels(rawEnabledChannels?: string): PaymentChannelConfig[] {
  const envVal =
    rawEnabledChannels ||
    process.env.PAYMENT_CHANNELS_ENABLED ||
    'bkash,nagad,rocket,upay,visa,mastercard,amex,nexus,internet_banking,emi,sslcommerz';

  const enabledKeys = envVal
    .toLowerCase()
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  const channels: PaymentChannelConfig[] = [];

  for (const key of enabledKeys) {
    if (ALL_PAYMENT_CHANNELS[key]) {
      channels.push(ALL_PAYMENT_CHANNELS[key]);
    }
  }

  // Ensure at least SSLCommerz fallback is present
  if (channels.length === 0) {
    channels.push(ALL_PAYMENT_CHANNELS.sslcommerz);
  }

  return channels;
}

/**
 * Calculates gateway convenience fee in integer Paisa for a given channel
 */
export function calculateChannelFeePaisa(
  subtotalPaisa: number,
  channelConfig: PaymentChannelConfig
): number {
  if (!channelConfig || channelConfig.feePercent <= 0) {
    return Math.round((channelConfig?.fixedFeeBDT || 0) * 100);
  }
  const variablePaisa = Math.round((subtotalPaisa * channelConfig.feePercent) / 100);
  const fixedPaisa = Math.round(channelConfig.fixedFeeBDT * 100);
  return variablePaisa + fixedPaisa;
}
