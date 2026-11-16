import { prisma } from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import { TransportBookingEngine } from '@/services/transport/bookingEngine';

export interface BusSearchParams {
  fromCity: string;
  toCity: string;
  journeyDate: string;
  operator?: string;
  coachType?: string;
}

export interface BusTripSummary {
  id: string;
  tripNumber: string;
  operatorId: string;
  operator: string;
  operatorLogo?: string;
  coachType: string;
  vehicleType: 'bus';
  fromCity: string;
  toCity: string;
  boardingPoint: string;
  droppingPoint: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes?: number;
  fareBDT: number;
  availableSeatsCount: number;
  amenities: string[];
  cancellationPolicy?: string;
  source: 'manual' | 'verified' | 'supplier' | 'demo';
  sourceUrl?: string;
  lastVerifiedAt?: string;
  seatRows: {
    rowNumber: number;
    seats: {
      seatNumber: string;
      status: 'AVAILABLE' | 'LOCKED' | 'BOOKED';
      genderRestriction: 'ANY' | 'FEMALE_ONLY' | 'MALE_ONLY';
      fare: number;
    }[];
  }[];
}

export class BusService {
  /**
   * Search inter-district bus trips matching origin, destination and journey date.
   */
  static async searchBuses(params: BusSearchParams): Promise<BusTripSummary[]> {
    const config = getServerConfig();
    const { fromCity, toCity, journeyDate, operator, coachType } = params;

    const cleanCity = (c: string) => {
      const lower = (c || '').toLowerCase().trim();
      if (lower.includes('cox')) return 'cox';
      if (lower.includes('chatt') || lower.includes('chitt')) return 'chatt';
      if (lower.includes('sajek') || lower.includes('khagra')) return 'khagra';
      if (lower.includes('baris') || lower.includes('barish')) return 'baris';
      if (lower.includes('sylhet')) return 'sylhet';
      if (lower.includes('sreem')) return 'sreem';
      if (lower.includes('bandar')) return 'bandar';
      if (lower.includes('ranga')) return 'ranga';
      if (lower.includes('rajsh')) return 'rajsh';
      if (lower.includes('khulna')) return 'khulna';
      if (lower.includes('bena')) return 'bena';
      if (lower.includes('kuak')) return 'kuak';
      if (lower.includes('rangp')) return 'rangp';
      if (lower.includes('bogu')) return 'bogu';
      return lower;
    };

    const kFrom = cleanCity(fromCity);
    const kTo = cleanCity(toCity);

    // Release any expired seat locks before querying live availability
    await TransportBookingEngine.releaseExpiredLocks();

    // Query trips from SQLite database
    const allTrips = await prisma.transportTrip.findMany({
      where: {
        journeyDate,
        status: { in: ['SCHEDULED', 'BOARDING'] },
        route: {
          operator: { vehicleType: 'BUS' },
        },
      },
      include: {
        route: {
          include: { operator: true },
        },
        seats: true,
      },
      orderBy: { departureTime: 'asc' },
    });

    // Filter by city matching
    let matchingTrips = allTrips.filter((t) => {
      const rFrom = cleanCity(t.route.fromCity);
      const rTo = cleanCity(t.route.toCity);
      return rFrom.includes(kFrom) && rTo.includes(kTo);
    });

    // Filter by operator or coachType if provided
    if (operator && operator !== 'ALL') {
      matchingTrips = matchingTrips.filter((t) => t.route.operator.name === operator);
    }
    if (coachType && coachType !== 'ALL') {
      matchingTrips = matchingTrips.filter((t) =>
        t.route.coachType.toLowerCase().includes(coachType.toLowerCase())
      );
    }

    // Suppress demo data if ALLOW_DEMO_DATA=false
    if (!config.ALLOW_DEMO_DATA) {
      matchingTrips = matchingTrips.filter((t) => t.source !== 'demo');
    }

    if (matchingTrips.length > 0) {
      return matchingTrips.map((trip) => {
        const availableSeats = trip.seats.filter((s) => s.status === 'AVAILABLE').length;

        // Group seats by row
        const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
        const seatRows: BusTripSummary['seatRows'] = [];

        rowLetters.forEach((letter, idx) => {
          const rowSeats = trip.seats
            .filter((s) => s.seatNumber.startsWith(letter))
            .sort((a, b) => a.seatNumber.localeCompare(b.seatNumber))
            .map((s) => ({
              seatNumber: s.seatNumber,
              status: s.status as any,
              genderRestriction: s.genderRestriction as any,
              fare: s.fareBDT,
            }));

          if (rowSeats.length > 0) {
            seatRows.push({
              rowNumber: idx + 1,
              seats: rowSeats,
            });
          }
        });

        let amenities: string[] = ['Air Conditioned', 'USB Charger', 'Emergency Hammer', 'CCTV'];
        try {
          if (trip.route.operator.amenities) {
            amenities = JSON.parse(trip.route.operator.amenities);
          }
        } catch {}

        return {
          id: trip.id,
          tripNumber: trip.tripNumber,
          operatorId: trip.route.operatorId,
          operator: trip.route.operator.name,
          coachType: trip.route.coachType,
          vehicleType: 'bus',
          fromCity: trip.route.fromCity,
          toCity: trip.route.toCity,
          boardingPoint: trip.route.boardingPoint,
          droppingPoint: trip.route.droppingPoint,
          departureTime: trip.departureTime,
          arrivalTime: trip.arrivalTime,
          durationMinutes: trip.route.durationMinutes || 360,
          fareBDT: trip.fareBDT,
          availableSeatsCount: availableSeats,
          amenities,
          cancellationPolicy: trip.route.operator.cancellationPolicy || 'Standard BRTA cancellation policy',
          source: (trip.source as any) || 'verified',
          sourceUrl: trip.sourceUrl || 'http://www.brta.gov.bd',
          lastVerifiedAt: trip.lastVerifiedAt ? trip.lastVerifiedAt.toISOString() : undefined,
          seatRows,
        };
      });
    }

    // Fallback if no specific trip generated for this date yet: query matching routes and generate on-demand
    const matchingRoutes = await prisma.transportRoute.findMany({
      where: {
        operator: { vehicleType: 'BUS' },
      },
      include: { operator: true },
    });

    const routesFiltered = matchingRoutes.filter((r) => {
      const rFrom = cleanCity(r.fromCity);
      const rTo = cleanCity(r.toCity);
      return rFrom.includes(kFrom) && rTo.includes(kTo);
    });

    if (routesFiltered.length > 0) {
      const results: BusTripSummary[] = [];

      for (const route of routesFiltered) {
        // Build on-demand trip representation
        const seatRows: BusTripSummary['seatRows'] = [];
        const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
        for (let r = 0; r < 8; r++) {
          const letter = rowLetters[r];
          const rowSeats: BusTripSummary['seatRows'][0]['seats'] = [];
          ['1', '2', '3', '4'].forEach((num) => {
            const isLadies = (r === 0 || r === 1) && (num === '1' || num === '2');
            rowSeats.push({
              seatNumber: `${letter}${num}`,
              status: 'AVAILABLE',
              genderRestriction: isLadies ? 'FEMALE_ONLY' : 'ANY',
              fare: route.fareBDT,
            });
          });
          seatRows.push({ rowNumber: r + 1, seats: rowSeats });
        }

        results.push({
          id: `route-${route.id}-${journeyDate}`,
          tripNumber: `TR-${route.fromCity.slice(0, 3)}-${route.toCity.slice(0, 3)}`,
          operatorId: route.operatorId,
          operator: route.operator.name,
          coachType: route.coachType,
          vehicleType: 'bus',
          fromCity: route.fromCity,
          toCity: route.toCity,
          boardingPoint: route.boardingPoint,
          droppingPoint: route.droppingPoint,
          departureTime: route.departureTime,
          arrivalTime: route.arrivalTime,
          durationMinutes: route.durationMinutes || 360,
          fareBDT: route.fareBDT,
          availableSeatsCount: route.totalSeats,
          amenities: ['Air Conditioned', 'Mineral Water', 'GPS Tracking', 'USB Charging'],
          cancellationPolicy: route.operator.cancellationPolicy || 'Standard BRTA cancellation policy',
          source: (route.source as any) || 'verified',
          sourceUrl: route.sourceUrl || 'http://www.brta.gov.bd',
          lastVerifiedAt: route.lastVerifiedAt ? route.lastVerifiedAt.toISOString() : undefined,
          seatRows,
        });
      }

      return results;
    }

    return [];
  }

  /**
   * Fetch full interactive seat map for a departure.
   */
  static async getTripSeatMap(tripId: string) {
    await TransportBookingEngine.releaseExpiredLocks();

    const trip = await prisma.transportTrip.findUnique({
      where: { id: tripId },
      include: {
        route: { include: { operator: true } },
        seats: true,
      },
    });

    if (!trip) {
      if (tripId.startsWith('route-')) {
        const raw = tripId.replace('route-', '');
        const lastDashIdx = raw.lastIndexOf('-');
        const secondLastDashIdx = raw.lastIndexOf('-', lastDashIdx - 1);
        const thirdLastDashIdx = raw.lastIndexOf('-', secondLastDashIdx - 1);
        const datePart = raw.slice(thirdLastDashIdx + 1);
        const routeId = raw.slice(0, thirdLastDashIdx);

        const route = await prisma.transportRoute.findUnique({
          where: { id: routeId },
          include: { operator: true },
        });

        if (!route) return null;

        const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        const seatRows = rowLetters.map((letter, r) => {
          const rowSeats: any[] = [];
          ['1', '2', '3', '4'].forEach((num) => {
            const isLadies = (r === 0 || r === 1) && (num === '1' || num === '2');
            rowSeats.push({
              seatNumber: `${letter}${num}`,
              seatClass: 'Business',
              status: 'AVAILABLE',
              genderRestriction: isLadies ? 'FEMALE_ONLY' : 'ANY',
              fare: route.fareBDT,
            });
          });
          return { rowNumber: r + 1, seats: rowSeats };
        });

        return {
          tripId,
          tripNumber: `TR-${route.fromCity.slice(0, 3)}-${route.toCity.slice(0, 3)}`,
          operator: route.operator.name,
          coachType: route.coachType,
          journeyDate: datePart,
          departureTime: route.departureTime,
          boardingPoint: route.boardingPoint,
          droppingPoint: route.droppingPoint,
          fareBDT: route.fareBDT,
          seatRows,
        };
      }
      return null;
    }

    const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    const seatRows = rowLetters.map((letter, idx) => {
      const seats = trip.seats
        .filter((s) => s.seatNumber.startsWith(letter))
        .sort((a, b) => a.seatNumber.localeCompare(b.seatNumber))
        .map((s) => ({
          seatNumber: s.seatNumber,
          seatClass: s.seatClass,
          status: s.status,
          genderRestriction: s.genderRestriction,
          fare: s.fareBDT,
        }));
      return {
        rowNumber: idx + 1,
        seats,
      };
    }).filter((r) => r.seats.length > 0);

    return {
      tripId: trip.id,
      tripNumber: trip.tripNumber,
      operator: trip.route.operator.name,
      coachType: trip.route.coachType,
      journeyDate: trip.journeyDate,
      departureTime: trip.departureTime,
      boardingPoint: trip.route.boardingPoint,
      droppingPoint: trip.route.droppingPoint,
      fareBDT: trip.fareBDT,
      seatRows,
    };
  }
}
