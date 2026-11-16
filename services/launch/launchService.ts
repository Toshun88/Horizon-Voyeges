import { prisma } from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import { TransportBookingEngine } from '@/services/transport/bookingEngine';

export interface LaunchSearchParams {
  fromCity: string;
  toCity: string;
  journeyDate: string;
  cabinClass?: string;
}

export interface LaunchVoyageSummary {
  id: string;
  tripNumber: string;
  operatorId: string;
  operator: string;
  vesselName: string;
  vesselRegistration: string;
  fromCity: string;
  toCity: string;
  boardingPoint: string;
  droppingPoint: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  startingFareBDT: number;
  cabinClasses: {
    type: string;
    capacity: number;
    fareBDT: number;
    availableCount: number;
    amenities: string[];
  }[];
  safetyEquipment: string;
  amenities: string[];
  cancellationPolicy: string;
  source: 'manual' | 'verified' | 'supplier' | 'demo';
  sourceUrl?: string;
  lastVerifiedAt?: string;
}

export class LaunchService {
  /**
   * Search river vessel voyages across Sadarghat river corridors.
   */
  static async searchLaunches(params: LaunchSearchParams): Promise<LaunchVoyageSummary[]> {
    const config = getServerConfig();
    const { fromCity = 'Dhaka', toCity = 'Barishal', journeyDate } = params;

    const cleanCity = (c: string) => {
      const lower = (c || '').toLowerCase().trim();
      if (lower.includes('baris') || lower.includes('barish')) return 'baris';
      if (lower.includes('bhola') || lower.includes('ilish')) return 'bhola';
      if (lower.includes('patua')) return 'patua';
      if (lower.includes('chand')) return 'chand';
      if (lower.includes('hatiya')) return 'hatiya';
      if (lower.includes('khulna')) return 'khulna';
      return lower;
    };

    const kFrom = cleanCity(fromCity);
    const kTo = cleanCity(toCity);

    // Query launch operators and their routes
    const routes = await prisma.transportRoute.findMany({
      where: {
        operator: { vehicleType: 'LAUNCH' },
      },
      include: {
        operator: {
          include: { vehicles: true },
        },
      },
      orderBy: { departureTime: 'asc' },
    });

    const matchingRoutes = routes.filter((r) => {
      const rFrom = cleanCity(r.fromCity);
      const rTo = cleanCity(r.toCity);
      return (rFrom.includes(kFrom) || kFrom.includes('dhaka')) && (rTo.includes(kTo) || kTo.includes(rTo));
    });

    // Group routes by operator and vessel
    const voyageMap = new Map<string, LaunchVoyageSummary>();

    for (const r of matchingRoutes) {
      const vehicle = r.operator.vehicles[0];
      const vesselName = vehicle ? vehicle.modelName : r.operator.name;
      const key = `${r.operatorId}-${vesselName}-${r.departureTime}`;

      if (!voyageMap.has(key)) {
        let amenities = ['Air Conditioned Cabins', 'Restaurant', 'Prayer Room', 'Emergency Medical Bay'];
        try {
          if (r.operator.amenities) amenities = JSON.parse(r.operator.amenities);
        } catch {}

        voyageMap.set(key, {
          id: `voyage-${r.id}-${journeyDate}`,
          tripNumber: `MV-${r.operator.name.slice(0, 3).toUpperCase()}-${r.departureTime.replace(':', '')}`,
          operatorId: r.operatorId,
          operator: r.operator.name,
          vesselName,
          vesselRegistration: vehicle?.registrationNumber || 'BIWTA-L-REG',
          fromCity: r.fromCity,
          toCity: r.toCity,
          boardingPoint: r.boardingPoint,
          droppingPoint: r.droppingPoint,
          departureTime: r.departureTime,
          arrivalTime: r.arrivalTime,
          durationMinutes: r.durationMinutes || 510,
          startingFareBDT: r.fareBDT,
          cabinClasses: [],
          safetyEquipment: 'Approved Marine Radar, Echo Sounder, GPS AIS, 100% Lifejackets, Life Rafts',
          amenities,
          cancellationPolicy: r.operator.cancellationPolicy || '12 hours before departure for 85% refund',
          source: (r.source as any) || 'verified',
          sourceUrl: r.sourceUrl || 'http://www.biwta.gov.bd',
          lastVerifiedAt: r.lastVerifiedAt ? r.lastVerifiedAt.toISOString() : undefined,
        });
      }

      const voyage = voyageMap.get(key)!;
      voyage.cabinClasses.push({
        type: r.coachType,
        capacity: r.coachType.includes('Double') ? 2 : r.coachType.includes('Family') ? 4 : 1,
        fareBDT: r.fareBDT,
        availableCount: r.totalSeats,
        amenities: ['Attached Washroom', 'LED Television', 'Intercom', 'Balcony View'],
      });

      if (r.fareBDT < voyage.startingFareBDT) {
        voyage.startingFareBDT = r.fareBDT;
      }
    }

    let result = Array.from(voyageMap.values());

    if (!config.ALLOW_DEMO_DATA) {
      result = result.filter((v) => v.source !== 'demo');
    }

    return result;
  }

  /**
   * Generates passenger manifest export for BIWTA compliance.
   */
  static async getPassengerManifest(routeId: string, journeyDate: string) {
    const bookings = await prisma.booking.findMany({
      where: {
        bookingType: 'LAUNCH',
        status: { in: ['CONFIRMED', 'PAID'] },
      },
      include: {
        items: true,
      },
    });

    return bookings.map((b, idx) => ({
      serialNumber: idx + 1,
      bookingReference: b.bookingReference,
      cabinNumber: b.items[0]?.title || 'Deluxe AC Cabin',
      guestName: b.guestName,
      phone: b.guestPhone,
      email: b.guestEmail,
      status: b.status,
    }));
  }
}
