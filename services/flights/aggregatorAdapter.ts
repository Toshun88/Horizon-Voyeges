import {
  FlightProvider,
  FlightResult,
  FlightSearchParams,
} from '../interfaces';

/**
 * Bangladesh GDS Reseller / NDC Aggregator Flight Adapter Stub
 * Covers Biman Bangladesh, US-Bangla, Novoair direct NDC connections.
 * 
 * Required Owner Actions for Go-Live:
 * 1. CAAB Agency License AT/3891/2024 verification with aggregator partner.
 * 2. API Key and B2B Deposit Account top-up.
 */
export class AggregatorFlightAdapter implements FlightProvider {
  async searchFlights(params: FlightSearchParams): Promise<FlightResult[]> {
    console.info('[BD Aggregator Stub] searchFlights called:', {
      route: `${params.from}-${params.to}`,
      pax: params.adults,
    });
    return [];
  }

  async getFare(flightId: string): Promise<FlightResult | null> {
    return null;
  }

  async createBooking(
    flightId: string,
    passengers: any[],
    contact: any
  ): Promise<{ bookingReference: string; success: boolean }> {
    return {
      bookingReference: `AGG-${Date.now().toString().slice(-6)}`,
      success: true,
    };
  }
}
