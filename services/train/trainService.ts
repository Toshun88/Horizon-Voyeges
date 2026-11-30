import { prisma } from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export type TrainBookingMode = 'api' | 'assisted' | 'deeplink';

export interface TrainSearchParams {
  fromStation: string; // e.g. "DA" or "Dhaka"
  toStation: string;   // e.g. "CA" or "Chattogram"
  journeyDate: string; // "YYYY-MM-DD"
  seatClass?: string;  // "Snigdha", "Shovan Chair", "AC Berth", "ALL"
}

export interface TrainSearchResult {
  id: string;
  trainNumber: string;
  name: string;
  nameBn: string;
  trainType: string;
  zone: string;
  fromStation: string;
  fromStationBn: string;
  fromStationCode: string;
  toStation: string;
  toStationBn: string;
  toStationCode: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  totalDistanceKm: number;
  offDay: string;
  isRunningOnDate: boolean;
  coaches: string[];
  runId?: string;
  classes: {
    className: string;
    classCode?: string;
    fareBDT: number;
    vatBDT: number;
    serviceChargeBDT?: number;
    totalPriceBDT: number;
    availableSeats?: number;
  }[];
  stoppages: {
    sequence: number;
    stationCode: string;
    stationName: string;
    stationNameBn: string;
    arrivalTime: string;
    departureTime: string;
    haltMinutes: number;
    distanceKm: number;
    dayOffset?: number;
    platformNumber?: string | null;
  }[];
  bookingMode: TrainBookingMode;
  deeplinkUrl: string;
  assistedFeeBDT: number;
  rules: {
    advanceBookingDays: number;
    maxTicketsPerNid: number;
    nidRequired: boolean;
    cancellationSummary: string;
    sourceUrl: string;
  };
}

export class TrainService {
  /**
   * Retrieves active train booking mode from environment.
   */
  static getBookingMode(): TrainBookingMode {
    const mode = process.env.TRAIN_BOOKING_MODE?.toLowerCase();
    if (mode === 'api') return 'api';
    if (mode === 'deeplink') return 'deeplink';
    return 'assisted'; // Default safe commercial mode for Bangladesh Railway
  }

  /**
   * Autocomplete train stations in English and Bangla.
   */
  static async getStations(query?: string) {
    if (!query || query.trim() === '') {
      return prisma.trainStation.findMany({
        orderBy: { name: 'asc' },
        take: 30,
      });
    }

    const q = query.trim().toLowerCase();
    return prisma.trainStation.findMany({
      where: {
        OR: [
          { code: { contains: q } },
          { name: { contains: q } },
          { nameBn: { contains: q } },
          { district: { contains: q } },
        ],
      },
      orderBy: { name: 'asc' },
      take: 20,
    });
  }

  /**
   * Search Bangladesh Railway intercity trains connecting two stations on a journey date.
   */
  static async searchTrains(params: TrainSearchParams): Promise<TrainSearchResult[]> {
    const { fromStation, toStation, journeyDate } = params;
    const bookingMode = this.getBookingMode();

    // Fetch official rules from TransportRule table
    const rules = await prisma.transportRule.findMany({
      where: { category: 'TRAIN' },
    });
    const ruleMap = new Map<string, string>();
    rules.forEach((r) => ruleMap.set(r.ruleKey, r.ruleValue));

    const advanceBookingDays = parseInt(ruleMap.get('TRAIN_ADVANCE_BOOKING_DAYS') || '10', 10);
    const maxTicketsPerNid = parseInt(ruleMap.get('TRAIN_MAX_SEATS_PER_NID') || '4', 10);
    const assistedFeeBDT = parseInt(ruleMap.get('TRAIN_ASSISTED_SERVICE_FEE') || '100', 10);

    // Normalize station search tokens
    const qFrom = fromStation.trim().toLowerCase();
    const qTo = toStation.trim().toLowerCase();

    // Fetch official distance fare tables
    const fareTables = await prisma.trainFareTable.findMany({
      where: { status: 'verified' },
      orderBy: { minDistanceKm: 'asc' },
    });

    // Find all intercity trains and their stoppages
    const trains = await prisma.trainService.findMany({
      include: {
        stoppages: {
          orderBy: { stopSequence: 'asc' },
        },
      },
      orderBy: { departureTime: 'asc' },
    });

    // Determine day of week for journeyDate
    const dateObj = new Date(journeyDate);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const journeyDayName = dayNames[dateObj.getDay()];

    const results: TrainSearchResult[] = [];

    for (const train of trains) {
      // Find origin and destination stops within the train route
      let fromStop = train.stoppages.find(
        (s) =>
          s.stationCode.toLowerCase() === qFrom ||
          s.stationName.toLowerCase().includes(qFrom) ||
          s.stationNameBn.includes(qFrom)
      );

      let toStop = train.stoppages.find(
        (s) =>
          s.stationCode.toLowerCase() === qTo ||
          s.stationName.toLowerCase().includes(qTo) ||
          s.stationNameBn.includes(qTo)
      );

      // Fallback: match origin/dest if stoppages are empty or end-to-end
      if (!fromStop && (train.originStation.toLowerCase().includes(qFrom) || train.originStationBn.includes(qFrom))) {
        fromStop = {
          id: 'origin',
          trainId: train.id,
          stationCode: 'DA',
          stationName: train.originStation,
          stationNameBn: train.originStationBn,
          stopSequence: 0,
          arrivalTime: train.departureTime,
          departureTime: train.departureTime,
          haltMinutes: 0,
          dayOffset: 0,
          distanceFromOriginKm: 0,
          platformNumber: '1',
          allowBoarding: true,
          allowDeboarding: false,
        };
      }

      if (!toStop && (train.destStation.toLowerCase().includes(qTo) || train.destStationBn.includes(qTo))) {
        toStop = {
          id: 'dest',
          trainId: train.id,
          stationCode: 'CA',
          stationName: train.destStation,
          stationNameBn: train.destStationBn,
          stopSequence: 99,
          arrivalTime: train.arrivalTime,
          departureTime: train.arrivalTime,
          haltMinutes: 0,
          dayOffset: 0,
          distanceFromOriginKm: train.totalDistanceKm,
          platformNumber: '1',
          allowBoarding: false,
          allowDeboarding: true,
        };
      }

      // Check if both stops exist and origin is reached before destination
      if (fromStop && toStop && fromStop.stopSequence < toStop.stopSequence) {
        const isRunningOnDate = train.offDay.toLowerCase() !== journeyDayName.toLowerCase();

        // Calculate travel duration
        const depParts = fromStop.departureTime.split(':').map(Number);
        const arrParts = toStop.arrivalTime.split(':').map(Number);
        let depMins = depParts[0] * 60 + depParts[1];
        let arrMins = arrParts[0] * 60 + arrParts[1];
        if (arrMins < depMins) arrMins += 24 * 60; // Overnight
        const durationMinutes = arrMins - depMins;

        // Calculate journey distance between selected stops
        const journeyDistKm = Math.abs(toStop.distanceFromOriginKm - fromStop.distanceFromOriginKm) || train.totalDistanceKm;

        // Parse fallback fares
        let fares: Record<string, number> = {};
        try {
          fares = JSON.parse(train.fareTableJson || '{}');
        } catch {}

        let coaches: string[] = ['Snigdha', 'Shovan Chair'];
        try {
          coaches = JSON.parse(train.coachesJson || '[]');
        } catch {}

        // Match official fare distance slabs
        const matchedFareSlabs = fareTables.filter(
          (f) =>
            (f.minDistanceKm === null || f.minDistanceKm <= journeyDistKm) &&
            (f.maxDistanceKm === null || f.maxDistanceKm >= journeyDistKm)
        );

        let classes = [];
        if (matchedFareSlabs.length > 0) {
          const seenClasses = new Set<string>();
          for (const slab of matchedFareSlabs) {
            if (seenClasses.has(slab.classCode)) continue;
            seenClasses.add(slab.classCode);
            const serviceFeePerTicket = 20;
            classes.push({
              className:
                slab.classCode === 'SHOVAN_CHAIR'
                  ? 'Shovan Chair'
                  : slab.classCode === 'SNIGDHA'
                  ? 'Snigdha'
                  : slab.classCode === 'AC_B'
                  ? 'AC Berth'
                  : slab.classCode,
              classCode: slab.classCode,
              fareBDT: slab.baseFareBDT,
              vatBDT: 0,
              serviceChargeBDT: serviceFeePerTicket,
              totalPriceBDT: slab.baseFareBDT + serviceFeePerTicket,
              availableSeats: isRunningOnDate ? undefined : 0,
            });
          }
        } else {
          classes = Object.entries(fares).map(([cls, baseFare]) => {
            const serviceFeePerTicket = 20;
            return {
              className: cls,
              fareBDT: baseFare,
              vatBDT: 0,
              serviceChargeBDT: serviceFeePerTicket,
              totalPriceBDT: baseFare + serviceFeePerTicket,
              availableSeats: isRunningOnDate ? undefined : 0,
            };
          });
        }

        // Pre-fill deep-link URL to official portal
        const deeplinkUrl = `https://eticket.railway.gov.bd/booking/train/search?fromcity=${encodeURIComponent(
          fromStop.stationName
        )}&tocity=${encodeURIComponent(toStop.stationName)}&doj=${encodeURIComponent(
          journeyDate
        )}&class=S_CHAIR`;

        results.push({
          id: train.id,
          trainNumber: train.trainNumber,
          name: train.name,
          nameBn: train.nameBn,
          trainType: train.trainType,
          zone: train.zone,
          fromStation: fromStop.stationName,
          fromStationBn: fromStop.stationNameBn,
          fromStationCode: fromStop.stationCode,
          toStation: toStop.stationName,
          toStationBn: toStop.stationNameBn,
          toStationCode: toStop.stationCode,
          departureTime: fromStop.departureTime,
          arrivalTime: toStop.arrivalTime,
          durationMinutes,
          totalDistanceKm: Math.abs(toStop.distanceFromOriginKm - fromStop.distanceFromOriginKm) || train.totalDistanceKm,
          offDay: train.offDay,
          isRunningOnDate,
          coaches,
          runId: `RUN-${train.trainNumber}-${journeyDate}`,
          classes,
          stoppages: train.stoppages.map((st) => ({
            sequence: st.stopSequence,
            stationCode: st.stationCode,
            stationName: st.stationName,
            stationNameBn: st.stationNameBn,
            arrivalTime: st.arrivalTime,
            departureTime: st.departureTime,
            haltMinutes: st.haltMinutes,
            distanceKm: st.distanceFromOriginKm,
            dayOffset: st.dayOffset,
            platformNumber: st.platformNumber,
          })),
          bookingMode,
          deeplinkUrl,
          assistedFeeBDT,
          rules: {
            advanceBookingDays,
            maxTicketsPerNid,
            nidRequired: true,
            cancellationSummary: '48h+: 10% deduction; 24-48h: 25%; 12-24h: 50%; <12h: Non-refundable',
            sourceUrl: 'https://eticket.railway.gov.bd',
          },
        });
      }
    }

    return results;
  }

  /**
   * Submit an assisted booking request to the agency concierge queue.
   */
  static async submitAssistedBooking(params: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    journeyDate: string;
    seatClass: string;
    passengerCount: number;
    passengerNames: string[];
    passengerNids: string[];
    contactPhone: string;
    contactEmail: string;
    ticketFareBDT: number;
  }) {
    const {
      trainNumber,
      trainName,
      fromStation,
      toStation,
      journeyDate,
      seatClass,
      passengerCount,
      passengerNames,
      passengerNids,
      contactPhone,
      contactEmail,
      ticketFareBDT,
    } = params;

    // Validate NID limit rule
    if (passengerCount > 4) {
      throw new Error('Maximum 4 tickets can be requested per NID under Bangladesh Railway guidelines.');
    }

    const serviceFeeBDT = 100 * passengerCount;
    const totalAmountBDT = ticketFareBDT + serviceFeeBDT;
    const requestId = `TR-REQ-${Math.floor(100000 + Math.random() * 900000)}`;

    const request = await prisma.trainAssistedRequest.create({
      data: {
        requestId,
        trainNumber,
        trainName,
        fromStation,
        toStation,
        journeyDate,
        seatClass,
        passengerCount,
        passengerNames: JSON.stringify(passengerNames),
        passengerNids: JSON.stringify(passengerNids),
        contactPhone,
        contactEmail,
        serviceFeeBDT,
        ticketFareBDT,
        totalAmountBDT,
        paymentStatus: 'PAID', // In assisted sandbox flow
        bookingStatus: 'REQUESTED',
        sourceUrl: 'https://eticket.railway.gov.bd',
      },
    });

    return {
      success: true,
      requestId: request.requestId,
      totalAmountBDT,
      status: request.bookingStatus,
      message: 'Assisted booking request placed with Horizon Voyages Railway Desk.',
    };
  }

  /**
   * Track the live status of an assisted train booking request.
   */
  static async getAssistedRequest(requestId: string) {
    return prisma.trainAssistedRequest.findUnique({
      where: { requestId },
    });
  }
}
