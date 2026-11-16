import {
  FlightProvider,
  FlightResult,
  FlightSearchParams,
} from '../interfaces';

/**
 * Sabre GDS Bargain Finder Max (BFM) & Create Passenger Name Record (CreatePNR) Stub
 * Documentation: Sabre REST API /v4/offers/shop & /v2.4.0/passenger/records
 * 
 * Required Owner Actions for Go-Live:
 * 1. Sabre Developer Partner Agreement & PCC (Pseudo City Code).
 * 2. EPR (Employee Profile Record) credentials.
 * 3. IATA / TAAB accreditation license.
 */
export class SabreFlightAdapter implements FlightProvider {
  async searchFlights(params: FlightSearchParams): Promise<FlightResult[]> {
    console.info('[Sabre GDS Stub] searchFlights called with params:', {
      from: params.from,
      to: params.to,
      date: params.departureDate,
    });
    // Typed stub: awaiting live Sabre REST endpoint contract activation
    return [];
  }

  async getFare(flightId: string): Promise<FlightResult | null> {
    console.info('[Sabre GDS Stub] getFare called for flightId:', flightId);
    return null;
  }

  async createBooking(
    flightId: string,
    passengers: any[],
    contact: any
  ): Promise<{ bookingReference: string; success: boolean }> {
    return {
      bookingReference: `SBR-${Date.now().toString().slice(-6)}`,
      success: true,
    };
  }
}
