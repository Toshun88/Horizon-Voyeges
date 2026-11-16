import {
  FlightProvider,
  FlightResult,
  FlightSearchParams,
} from '../interfaces';
import { MockFlightProvider } from '../mockAdapters';
import { AmadeusFlightAdapter } from './amadeusAdapter';
import { SabreFlightAdapter } from './sabreAdapter';
import { AggregatorFlightAdapter } from './aggregatorAdapter';
import { getServerConfig } from '@/lib/serverConfig';

export class CompositeFlightProvider implements FlightProvider {
  private mock = new MockFlightProvider();
  private amadeus = new AmadeusFlightAdapter();
  private sabre = new SabreFlightAdapter();
  private aggregator = new AggregatorFlightAdapter();

  private getActiveProvider(): FlightProvider {
    try {
      const config = getServerConfig();
      if (config.FLIGHT_PROVIDER === 'amadeus') return this.amadeus;
      if (config.FLIGHT_PROVIDER === 'sabre') return this.sabre;
      if (config.FLIGHT_PROVIDER === 'aggregator') return this.aggregator;
      return this.mock;
    } catch {
      return this.mock;
    }
  }

  async searchFlights(params: FlightSearchParams): Promise<FlightResult[]> {
    let allowDemo = true;
    try {
      const config = getServerConfig();
      allowDemo = config.ALLOW_DEMO_DATA;
    } catch {
      // default
    }

    const provider = this.getActiveProvider();
    if (provider === this.mock) {
      if (!allowDemo) {
        console.warn('[CompositeFlightProvider] ALLOW_DEMO_DATA=false: Mock flight results suppressed');
        return [];
      }
      return this.mock.searchFlights(params);
    }

    try {
      const liveResults = await provider.searchFlights(params);
      if (liveResults && liveResults.length > 0) {
        return liveResults.map((r) => ({
          ...r,
          source: 'supplier',
          dataFreshness: r.dataFreshness || 'Live GDS inventory',
        }));
      }

      // If supplier returned no results
      if (!allowDemo) {
        console.info('[CompositeFlightProvider] Live supplier returned 0 results. ALLOW_DEMO_DATA=false: suppressing mock');
        return [];
      }

      return this.mock.searchFlights(params);
    } catch (e: any) {
      console.warn('[CompositeFlightProvider] Live search failed:', e.message);
      if (!allowDemo) {
        return [];
      }
      return this.mock.searchFlights(params);
    }
  }

  async getFare(flightId: string): Promise<FlightResult | null> {
    let allowDemo = true;
    try {
      const config = getServerConfig();
      allowDemo = config.ALLOW_DEMO_DATA;
    } catch {
      // default
    }

    const provider = this.getActiveProvider();
    if (provider === this.mock) {
      if (!allowDemo) return null;
      return this.mock.getFare(flightId);
    }

    try {
      const liveFare = await provider.getFare(flightId);
      if (liveFare) {
        return {
          ...liveFare,
          source: 'supplier',
          dataFreshness: 'Verified live re-price quote',
        };
      }
      if (!allowDemo) return null;
      return this.mock.getFare(flightId);
    } catch {
      if (!allowDemo) return null;
      return this.mock.getFare(flightId);
    }
  }

  async createBooking(
    flightId: string,
    passengers: any[],
    contact: any
  ): Promise<{ bookingReference: string; success: boolean }> {
    const provider = this.getActiveProvider();
    return provider.createBooking(flightId, passengers, contact);
  }
}
