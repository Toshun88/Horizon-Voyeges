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
    ratePercent: 0.5,
    fixedPaisa: 0,
    displayName: 'bKash (0.5% gateway charge)',
  },
  NAGAD: {
    method: 'NAGAD',
    ratePercent: 0.4,
    fixedPaisa: 0,
    displayName: 'Nagad (0.4% gateway charge)',
  },
  ROCKET: {
    method: 'ROCKET',
    ratePercent: 0.5,
    fixedPaisa: 0,
    displayName: 'Rocket (0.5% gateway charge)',
  },
  UPAY: {
    method: 'UPAY',
    ratePercent: 0.4,
    fixedPaisa: 0,
    displayName: 'Upay (0.4% gateway charge)',
  },
  CARD: {
    method: 'CARD',
    ratePercent: 0.8,
    fixedPaisa: 0,
    displayName: 'Visa / MasterCard / AMEX (0.8% card processing fee)',
  },
  VISA: {
    method: 'VISA',
    ratePercent: 0.8,
    fixedPaisa: 0,
    displayName: 'Visa Card (0.8% processing fee)',
  },
  MASTERCARD: {
    method: 'MASTERCARD',
    ratePercent: 0.8,
    fixedPaisa: 0,
    displayName: 'Mastercard (0.8% processing fee)',
  },
  AMEX: {
    method: 'AMEX',
    ratePercent: 1.0,
    fixedPaisa: 0,
    displayName: 'American Express (1.0% processing fee)',
  },
  NEXUS: {
    method: 'NEXUS',
    ratePercent: 0.5,
    fixedPaisa: 0,
    displayName: 'DBBL Nexus (0.5% processing fee)',
  },
  INTERNET_BANKING: {
    method: 'INTERNET_BANKING',
    ratePercent: 0.8,
    fixedPaisa: 0,
    displayName: 'Internet Banking (0.8% gateway charge)',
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
    ratePercent: 0.5,
    fixedPaisa: 0,
    displayName: 'SSLCommerz Gateway (0.5% fee)',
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

export interface BookingPricingSummary {
  baseAmount: number;
  taxAmount: number;
  subtotal: number;
  ticketCount: number;
  surchargeLabel: string;
  waiveGatewayFee: boolean;
}

/**
 * Shared checkout pricing calculation across review and payment steps.
 * Applies strictly 20 BDT per ticket ONLY for Train tickets, and affordable surcharges for other categories.
 */
export function calculateBookingPricing(
  bookingType: string,
  item: any,
  travelerCount: number
): BookingPricingSummary {
  const count = Math.max(1, travelerCount || 1);

  if (bookingType === 'TRAIN' && item) {
    const ticketCount = Math.max(
      1,
      item?.seats?.length || item?.selectedSeats?.length || item?.passengerCount || count
    );
    const baseAmount = item.totalPrice || (item.fareBDT ? item.fareBDT * ticketCount : 1850);
    const taxAmount = 20 * ticketCount; // Strict ৳20 per train ticket ONLY
    return {
      baseAmount,
      taxAmount,
      subtotal: baseAmount + taxAmount,
      ticketCount,
      surchargeLabel: `Train Service Fee (৳20 × ${ticketCount} ${ticketCount === 1 ? 'ticket' : 'tickets'})`,
      waiveGatewayFee: true,
    };
  }

  let baseAmount = 0;
  let taxAmount = 0;

  if (bookingType === 'FLIGHT' && item) {
    baseAmount = (item.basePrice || 3500) * count;
    const rawTax = item.taxPrice || 150;
    taxAmount = Math.min(rawTax, Math.round((item.basePrice || 3500) * 0.04)) * count;
  } else if (bookingType === 'HOTEL' && item) {
    const total = item.totalPrice || 8500;
    baseAmount = Math.round(total * 0.96);
    taxAmount = Math.round(total * 0.04);
  } else if (bookingType === 'PACKAGE' && item?.isGroupTour) {
    const total = item.totalPrice || 15000;
    return {
      baseAmount: total,
      taxAmount: 0,
      subtotal: total,
      ticketCount: item.memberCount || count,
      surchargeLabel: 'All-Inclusive Group Tour Breakdown (Offline Cash • 0% Fee)',
      waiveGatewayFee: true,
    };
  } else if (bookingType === 'PACKAGE' && item) {
    const total = item.totalPrice || 15000;
    baseAmount = Math.round(total * 0.97);
    taxAmount = Math.round(total * 0.03);
  } else if ((bookingType === 'BUS' || bookingType === 'LAUNCH') && item) {
    baseAmount = item.totalPrice || item.fareBDT || 2200;
    taxAmount = Math.round(baseAmount * 0.02);
  } else if (bookingType === 'VISA' && item) {
    const applicants = item.applicantCount || count;
    baseAmount = item.totalPrice || (item.feeBDT || 4500) * applicants;
    taxAmount = item.serviceFee ?? 200;
  } else {
    baseAmount = item?.totalPrice || 4500;
    taxAmount = Math.round(baseAmount * 0.03);
  }

  return {
    baseAmount,
    taxAmount,
    subtotal: baseAmount + taxAmount,
    ticketCount: count,
    surchargeLabel: 'Taxes & Service Surcharges',
    waiveGatewayFee: false,
  };
}
