import {
  HotelProvider,
  HotelResult,
  HotelRoomResult,
  HotelSearchParams,
} from '../interfaces';
import { MockHotelProvider } from '../mockAdapters';
import { HotelbedsAdapter } from './hotelbedsAdapter';
import { getServerConfig } from '@/lib/serverConfig';

export class CompositeHotelProvider implements HotelProvider {
  private mock = new MockHotelProvider();
  private hotelbeds = new HotelbedsAdapter();

  private getActiveProvider(): HotelProvider {
    try {
      const config = getServerConfig();
      if (config.HOTEL_PROVIDER === 'hotelbeds') return this.hotelbeds;
      return this.mock;
    } catch {
      return this.mock;
    }
  }

  async searchHotels(params: HotelSearchParams): Promise<HotelResult[]> {
    const provider = this.getActiveProvider();
    const results = await provider.searchHotels(params);
    if (results && results.length > 0) return results;
    return this.mock.searchHotels(params);
  }

  async getHotelBySlug(slug: string): Promise<(HotelResult & { rooms: HotelRoomResult[] }) | null> {
    const provider = this.getActiveProvider();
    const res = await provider.getHotelBySlug(slug);
    if (res) return res;
    return this.mock.getHotelBySlug(slug);
  }

  async createBooking(
    roomId: string,
    dates: { checkIn: string; checkOut: string },
    guest: any
  ): Promise<{ bookingReference: string; success: boolean }> {
    return this.getActiveProvider().createBooking(roomId, dates, guest);
  }
}
