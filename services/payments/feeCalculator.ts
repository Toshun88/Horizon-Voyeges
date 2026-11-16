export type PaymentMethodType =
  | 'BKASH'
  | 'NAGAD'
  | 'ROCKET'
  | 'UPAY'
  | 'CARD'
  | 'VISA'
  | 'MASTERCARD'
  | 'AMEX'
  | 'NEXUS'
  | 'INTERNET_BANKING'
  | 'EMI'
  | 'OFFICE'
  | 'SSLCOMMERZ';

export interface GatewayFeeRule {
  method: PaymentMethodType;
  ratePercent: number; // e.g. 1.5 for 1.5%
  fixedPaisa: number;  // optional flat fee in paisa
  displayName: string;
}

export const GATEWAY_FEE_RATES: Record<PaymentMethodType, GatewayFeeRule> = {
  BKASH: {
    method: 'BKASH',
    ratePercent: 1.5,
    fixedPaisa: 0,
    displayName: 'bKash (1.5% gateway charge)',
  },
  NAGAD: {
    method: 'NAGAD',
    ratePercent: 1.2,
    fixedPaisa: 0,
    displayName: 'Nagad (1.2% gateway charge)',
  },
  ROCKET: {
    method: 'ROCKET',
    ratePercent: 1.5,
    fixedPaisa: 0,
    displayName: 'Rocket (1.5% gateway charge)',
  },
  UPAY: {
    method: 'UPAY',
    ratePercent: 1.5,
    fixedPaisa: 0,
    displayName: 'Upay (1.5% gateway charge)',
  },
  CARD: {
    method: 'CARD',
    ratePercent: 2.0,
    fixedPaisa: 0,
    displayName: 'Visa / MasterCard / AMEX (2.0% card processing fee)',
  },
  VISA: {
    method: 'VISA',
    ratePercent: 2.0,
    fixedPaisa: 0,
    displayName: 'Visa Card (2.0% processing fee)',
  },
  MASTERCARD: {
    method: 'MASTERCARD',
    ratePercent: 2.0,
    fixedPaisa: 0,
    displayName: 'Mastercard (2.0% processing fee)',
  },
  AMEX: {
    method: 'AMEX',
    ratePercent: 2.5,
    fixedPaisa: 0,
    displayName: 'American Express (2.5% processing fee)',
  },
  NEXUS: {
    method: 'NEXUS',
    ratePercent: 1.5,
    fixedPaisa: 0,
    displayName: 'DBBL Nexus (1.5% processing fee)',
  },
  INTERNET_BANKING: {
    method: 'INTERNET_BANKING',
    ratePercent: 1.8,
    fixedPaisa: 0,
    displayName: 'Internet Banking (1.8% gateway charge)',
  },
  EMI: {
    method: 'EMI',
    ratePercent: 0.0,
    fixedPaisa: 0,
    displayName: '0% EMI Installments (0% charge)',
  },
  OFFICE: {
    method: 'OFFICE',
    ratePercent: 0.0,
    fixedPaisa: 0,
    displayName: 'Pay at Counter / Direct Bank Transfer (0% free)',
  },
  SSLCOMMERZ: {
    method: 'SSLCOMMERZ',
    ratePercent: 1.5,
    fixedPaisa: 0,
    displayName: 'SSLCommerz Gateway (1.5% fee)',
  },
};

export interface FeeCalculation {
  method: PaymentMethodType;
  ratePercent: number;
  baseAmountBDT: number;
  baseAmountPaisa: number;
  feeAmountBDT: number;
  feeAmountPaisa: number;
  totalAmountBDT: number;
  totalAmountPaisa: number;
}

export function calculateGatewayFee(
  baseAmountBDT: number,
  method: PaymentMethodType = 'BKASH'
): FeeCalculation {
  const rule = GATEWAY_FEE_RATES[method] || GATEWAY_FEE_RATES.BKASH;
  const baseAmountPaisa = Math.round(baseAmountBDT * 100);
  
  // Calculate fee in integer paisa using exact round
  const feeAmountPaisa = Math.round((baseAmountPaisa * rule.ratePercent) / 100) + rule.fixedPaisa;
  const totalAmountPaisa = baseAmountPaisa + feeAmountPaisa;

  return {
    method,
    ratePercent: rule.ratePercent,
    baseAmountBDT: baseAmountPaisa / 100,
    baseAmountPaisa,
    feeAmountBDT: feeAmountPaisa / 100,
    feeAmountPaisa,
    totalAmountBDT: totalAmountPaisa / 100,
    totalAmountPaisa,
  };
}
