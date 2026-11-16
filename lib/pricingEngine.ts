import { getServerConfig } from './serverConfig';

export interface SupplierFare {
  baseFareBdt: number;
  taxBdt: number;
  isDomestic: boolean;
}

export interface CalculatedFare {
  supplierBase: number;
  supplierTax: number;
  markupAmount: number;
  serviceFee: number;
  customerBasePrice: number;
  customerTaxPrice: number;
  customerTotalPrice: number;
}

export class PricingEngine {
  /**
   * Calculate customer prices applying markup percentage and service fee
   */
  static calculateFlightPrice(fare: SupplierFare): CalculatedFare {
    const config = getServerConfig();
    const markupPercent = fare.isDomestic
      ? config.DOMESTIC_FLIGHT_MARKUP_PERCENT
      : config.INTL_FLIGHT_MARKUP_PERCENT;

    const markupAmount = Math.round((fare.baseFareBdt * markupPercent) / 100);
    const serviceFee = config.FLIGHT_SERVICE_FEE_BDT;

    const customerBasePrice = fare.baseFareBdt + markupAmount;
    const customerTaxPrice = fare.taxBdt;
    const customerTotalPrice = customerBasePrice + customerTaxPrice + serviceFee;

    return {
      supplierBase: fare.baseFareBdt,
      supplierTax: fare.taxBdt,
      markupAmount,
      serviceFee,
      customerBasePrice,
      customerTaxPrice,
      customerTotalPrice,
    };
  }
}
