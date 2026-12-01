import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import {
  FlightProvider,
  FlightResult,
  FlightSearchParams,
  HotelProvider,
  HotelResult,
  HotelRoomResult,
  HotelSearchParams,
  BusProvider,
  LaunchProvider,
  BusLaunchTrip,
  BusLaunchSearchParams,
  PaymentProvider,
  PaymentInitiateRequest,
  PaymentInitiateResponse,
  NotificationProvider,
  NotificationPayload,
  TrainProvider,
  TrainSearchParams,
  TrainSearchResult,
  StorageProvider,
} from './interfaces';
import { generatePnr, getTodayDateString } from '@/lib/utils';
import {
  getBusTerminalLabel,
  getTrainStationLabel,
  estimateBusSeatFareBDT,
  resolveCityTransportProfile,
} from '@/lib/transport/cityTerminals';

// Helper to optionally simulate network latency only when explicitly enabled via SIMULATE_MOCK_LATENCY=true
function sleep(minMs = 350, maxMs = 700): Promise<void> {
  if (process.env.SIMULATE_MOCK_LATENCY !== 'true') {
    return Promise.resolve();
  }
  const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Simple deterministic hash from string
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export class MockFlightProvider implements FlightProvider {
  private async buildSingleLegFlights(params: {
    from: string;
    to: string;
    fromCityOverride?: string;
    toCityOverride?: string;
    departureDate: string;
    cabinClass?: FlightSearchParams['cabinClass'];
  }): Promise<FlightResult[]> {
    const fromCode = params.from?.toUpperCase() || 'DAC';
    const toCode = params.to?.toUpperCase() || 'CXB';

    const fromAirport = await prisma.airport.findUnique({ where: { code: fromCode } });
    const toAirport = await prisma.airport.findUnique({ where: { code: toCode } });

    const fromCity = params.fromCityOverride || fromAirport?.city || fromCode;
    const toCity = params.toCityOverride || toAirport?.city || toCode;

    const airlines = [
      { code: 'BS', name: 'US-Bangla Airlines', logo: '/images/airlines/usbangla.png', aircraft: 'ATR 72-600' },
      { code: 'BG', name: 'Biman Bangladesh Airlines', logo: '/images/airlines/biman.png', aircraft: 'Boeing 737-800' },
      { code: 'VQ', name: 'Novoair', logo: '/images/airlines/novoair.png', aircraft: 'ATR 72-500' },
      { code: '2A', name: 'Air Astra', logo: '/images/airlines/airastra.png', aircraft: 'ATR 72-600' },
      { code: 'EK', name: 'Emirates', logo: '/images/airlines/emirates.png', aircraft: 'Boeing 777-300ER' },
      { code: 'TG', name: 'Thai Airways', logo: '/images/airlines/thai.png', aircraft: 'Airbus A350-900' },
    ];

    const results: FlightResult[] = [];
    const dateSeed = hashString(`${fromCode}-${toCode}-${params.departureDate || getTodayDateString(0)}`);
    const domesticSet = new Set(['DAC', 'CXB', 'CGP', 'ZYL', 'RJH', 'JSR', 'BZL', 'SPD']);
    const isDomestic =
      (fromAirport?.isDomestic && toAirport?.isDomestic) ||
      (domesticSet.has(fromCode) && domesticSet.has(toCode));

    const cabinMultiplier =
      params.cabinClass === 'FIRST'
        ? 2.4
        : params.cabinClass === 'BUSINESS'
        ? 1.75
        : params.cabinClass === 'PREMIUM_ECONOMY'
        ? 1.3
        : 1.0;

    const baseFares = isDomestic ? [3800, 4200, 4500, 4900, 5200] : [24000, 31000, 37500, 42000, 48000];
    const departureSlots = isDomestic
      ? [
          { dep: '07:30', arr: '08:35', dur: 65, stops: 0 },
          { dep: '09:15', arr: '10:20', dur: 65, stops: 0 },
          { dep: '11:45', arr: '12:50', dur: 65, stops: 0 },
          { dep: '14:20', arr: '15:25', dur: 65, stops: 0 },
          { dep: '17:00', arr: '18:05', dur: 65, stops: 0 },
          { dep: '19:30', arr: '20:35', dur: 65, stops: 0 },
        ]
      : [
          { dep: '03:15', arr: '07:45', dur: 270, stops: 0 },
          { dep: '10:15', arr: '15:30', dur: 315, stops: 0 },
          { dep: '13:40', arr: '19:50', dur: 370, stops: 1 },
          { dep: '18:20', arr: '23:40', dur: 320, stops: 0 },
          { dep: '22:30', arr: '06:15', dur: 465, stops: 1 },
        ];

    const selectedAirlines = isDomestic ? airlines.slice(0, 4) : airlines;

    departureSlots.forEach((slot, index) => {
      const airline = selectedAirlines[index % selectedAirlines.length];
      const basePrice = Math.round(
        (baseFares[index % baseFares.length] + ((dateSeed + index * 137) % 500)) * cabinMultiplier
      );
      const taxPrice = isDomestic ? 725 : Math.floor(basePrice * 0.18);
      const flightNum = `${airline.code}-${300 + ((dateSeed + index * 43) % 690)}`;

      results.push({
        id: `fl-${fromCode}-${toCode}-${flightNum}-${index}`,
        flightNumber: flightNum,
        airlineCode: airline.code,
        airlineName: airline.name,
        airlineLogo: airline.logo,
        tripType: 'oneWay',
        departureDate: params.departureDate,
        fromAirportCode: fromCode,
        fromCity,
        toAirportCode: toCode,
        toCity,
        departureTime: slot.dep,
        arrivalTime: slot.arr,
        durationMinutes: slot.dur,
        stops: slot.stops,
        baggageKg: isDomestic ? (index % 2 === 0 ? 20 : 25) : 30,
        refundable: index % 3 !== 2,
        basePrice,
        taxPrice,
        totalPrice: basePrice + taxPrice,
        cabinClass: params.cabinClass || 'ECONOMY',
        seatsAvailable: 4 + ((dateSeed + index) % 5),
        aircraft: airline.aircraft,
        source: 'demo',
        dataFreshness: 'Demo sandbox flight (Simulated)',
        itinerary: [
          {
            segmentNumber: 1,
            airline: airline.name,
            flightNumber: flightNum,
            origin: `${fromCity} (${fromCode})`,
            destination: `${toCity} (${toCode})`,
            depTime: slot.dep,
            arrTime: slot.arr,
            duration: `${Math.floor(slot.dur / 60)}h ${slot.dur % 60}m`,
            aircraft: airline.aircraft,
          },
        ],
        fareRules: {
          cancellationFee: isDomestic ? 1000 : 4500,
          dateChangeFee: isDomestic ? 500 : 2500,
          handBaggage: '7 kg (1 piece)',
          checkInBaggage: `${isDomestic ? 20 : 30} kg checked allowance`,
        },
      });
    });

    return results;
  }

  async searchFlights(params: FlightSearchParams): Promise<FlightResult[]> {
    await sleep(400, 750);

    const departureDate = params.departureDate || getTodayDateString(0);

    // Multi-City Flight Package (Combines each leg sequentially into complete itineraries)
    if (params.tripType === 'multiCity' && Array.isArray(params.legs) && params.legs.length >= 2) {
      const legPools = await Promise.all(
        params.legs.map((leg) =>
          this.buildSingleLegFlights({
            from: leg.from,
            to: leg.to,
            fromCityOverride: leg.fromCity,
            toCityOverride: leg.toCity,
            departureDate: leg.departureDate || departureDate,
            cabinClass: params.cabinClass,
          })
        )
      );

      const firstPool = legPools[0] || [];
      return firstPool.map((lead, idx) => {
        const chosenLegs = legPools.map((pool, legIdx) => {
          const picked = pool[(idx + legIdx) % pool.length] || lead;
          return {
            picked,
            inputLeg: params.legs![legIdx],
          };
        });

        const totalBase = chosenLegs.reduce((sum, l) => sum + l.picked.basePrice, 0);
        const totalTax = chosenLegs.reduce((sum, l) => sum + l.picked.taxPrice, 0);
        const totalDuration = chosenLegs.reduce((sum, l) => sum + l.picked.durationMinutes, 0);
        const lastLeg = chosenLegs[chosenLegs.length - 1].picked;

        return {
          ...lead,
          id: `mc-${chosenLegs.map((l) => l.picked.flightNumber).join('-')}-${idx}`,
          flightNumber: chosenLegs.map((l) => l.picked.flightNumber).join(' + '),
          tripType: 'multiCity',
          departureDate: chosenLegs[0].inputLeg.departureDate || departureDate,
          returnDate: lastLeg.departureDate,
          fromAirportCode: lead.fromAirportCode,
          fromCity: lead.fromCity,
          toAirportCode: lastLeg.toAirportCode,
          toCity: lastLeg.toCity,
          durationMinutes: totalDuration,
          stops: Math.max(0, chosenLegs.length - 1),
          basePrice: totalBase,
          taxPrice: totalTax,
          totalPrice: totalBase + totalTax,
          legsSummary: chosenLegs.map(({ picked, inputLeg }, legIdx) => ({
            legNumber: legIdx + 1,
            fromAirportCode: picked.fromAirportCode,
            fromCity: picked.fromCity,
            toAirportCode: picked.toAirportCode,
            toCity: picked.toCity,
            departureDate: inputLeg.departureDate || picked.departureDate || departureDate,
            depTime: picked.departureTime,
            arrTime: picked.arrivalTime,
            durationMinutes: picked.durationMinutes,
            flightNumber: picked.flightNumber,
            airline: picked.airlineName,
            aircraft: picked.aircraft,
          })),
          itinerary: chosenLegs.map(({ picked, inputLeg }, legIdx) => ({
            segmentNumber: legIdx + 1,
            airline: picked.airlineName,
            flightNumber: picked.flightNumber,
            origin: `${picked.fromCity} (${picked.fromAirportCode}) • ${inputLeg.departureDate}`,
            destination: `${picked.toCity} (${picked.toAirportCode})`,
            depTime: picked.departureTime,
            arrTime: picked.arrivalTime,
            duration: `${Math.floor(picked.durationMinutes / 60)}h ${picked.durationMinutes % 60}m`,
            aircraft: picked.aircraft,
          })),
        };
      });
    }

    // Outbound leg search (shared for oneWay and roundTrip)
    const outboundFlights = await this.buildSingleLegFlights({
      from: params.from,
      to: params.to,
      departureDate,
      cabinClass: params.cabinClass,
    });

    // Round-Trip Flight Package (Pairs outbound + return on returnDate)
    if (params.tripType === 'roundTrip') {
      const returnDate = params.returnDate || departureDate;
      const returnFlights = await this.buildSingleLegFlights({
        from: params.to,
        to: params.from,
        departureDate: returnDate,
        cabinClass: params.cabinClass,
      });

      return outboundFlights.map((out, idx) => {
        const ret = returnFlights[(idx + 1) % returnFlights.length] || returnFlights[0] || out;
        // ~5% round-trip combined fare efficiency
        const combinedBase = Math.round((out.basePrice + ret.basePrice) * 0.95);
        const combinedTax = out.taxPrice + ret.taxPrice;

        return {
          ...out,
          id: `rt-${out.flightNumber}-${ret.flightNumber}-${idx}`,
          flightNumber: `${out.flightNumber} / ${ret.flightNumber}`,
          tripType: 'roundTrip',
          departureDate,
          returnDate,
          basePrice: combinedBase,
          taxPrice: combinedTax,
          totalPrice: combinedBase + combinedTax,
          durationMinutes: out.durationMinutes + ret.durationMinutes,
          legsSummary: [
            {
              legNumber: 1,
              fromAirportCode: out.fromAirportCode,
              fromCity: out.fromCity,
              toAirportCode: out.toAirportCode,
              toCity: out.toCity,
              departureDate,
              depTime: out.departureTime,
              arrTime: out.arrivalTime,
              durationMinutes: out.durationMinutes,
              flightNumber: out.flightNumber,
              airline: out.airlineName,
              aircraft: out.aircraft,
            },
            {
              legNumber: 2,
              fromAirportCode: ret.fromAirportCode,
              fromCity: ret.fromCity,
              toAirportCode: ret.toAirportCode,
              toCity: ret.toCity,
              departureDate: returnDate,
              depTime: ret.departureTime,
              arrTime: ret.arrivalTime,
              durationMinutes: ret.durationMinutes,
              flightNumber: ret.flightNumber,
              airline: ret.airlineName,
              aircraft: ret.aircraft,
            },
          ],
          itinerary: [
            {
              segmentNumber: 1,
              airline: out.airlineName,
              flightNumber: out.flightNumber,
              origin: `${out.fromCity} (${out.fromAirportCode}) • Outbound ${departureDate}`,
              destination: `${out.toCity} (${out.toAirportCode})`,
              depTime: out.departureTime,
              arrTime: out.arrivalTime,
              duration: `${Math.floor(out.durationMinutes / 60)}h ${out.durationMinutes % 60}m`,
              aircraft: out.aircraft,
            },
            {
              segmentNumber: 2,
              airline: ret.airlineName,
              flightNumber: ret.flightNumber,
              origin: `${ret.fromCity} (${ret.fromAirportCode}) • Return ${returnDate}`,
              destination: `${ret.toCity} (${ret.toAirportCode})`,
              depTime: ret.departureTime,
              arrTime: ret.arrivalTime,
              duration: `${Math.floor(ret.durationMinutes / 60)}h ${ret.durationMinutes % 60}m`,
              aircraft: ret.aircraft,
            },
          ],
        };
      });
    }

    return outboundFlights;
  }

  async getFare(flightId: string): Promise<FlightResult | null> {
    await sleep(250, 400);
    const flights = await this.searchFlights({
      from: 'DAC',
      to: 'CXB',
      departureDate: getTodayDateString(0),
      tripType: 'oneWay',
      adults: 1,
      children: 0,
      infants: 0,
      cabinClass: 'ECONOMY',
    });
    return flights.find((f) => f.id === flightId) || flights[0] || null;
  }

  async createBooking(flightId: string, passengers: any[], contact: any) {
    await sleep(500, 800);
    const pnr = generatePnr();
    return {
      bookingReference: pnr,
      success: true,
    };
  }
}

export class MockHotelProvider implements HotelProvider {
  async searchHotels(params: HotelSearchParams): Promise<HotelResult[]> {
    await sleep(400, 750);
    const dest = params.destination?.toLowerCase() || '';

    let allowDemo = true;
    try {
      const cfg = getServerConfig();
      allowDemo = cfg.ALLOW_DEMO_DATA;
    } catch {
      allowDemo = true;
    }

    const hotels = await prisma.hotel.findMany({
      where: allowDemo ? {} : { source: { not: 'demo' } },
      include: { rooms: true },
    });

    const destTokens = dest
      .split(/[\s,&/()-]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3 && !['the', 'and', 'valley', 'island', 'umrah', 'city'].includes(t));

    const filtered = hotels.filter((h) => {
      if (dest === '' || dest === 'all') return true;
      const haystack = `${h.name} ${h.city} ${h.area} ${h.location}`.toLowerCase();
      if (haystack.includes(dest)) return true;
      return destTokens.some((tok) => haystack.includes(tok));
    });

    const targetList = filtered.length > 0 ? filtered : hotels;

    return targetList.map((h) => ({
      id: h.id,
      name: h.name,
      slug: h.slug,
      starRating: h.starRating,
      guestRating: h.guestRating,
      reviewCount: h.reviewCount,
      location: h.location,
      city: h.city,
      area: h.area,
      address: h.address,
      description: h.description,
      mainImage: h.mainImage,
      images: JSON.parse(h.images || '[]'),
      amenities: JSON.parse(h.amenities || '[]'),
      startingPrice: h.startingPrice,
      originalPrice: Math.round(h.startingPrice * 1.25),
      featured: h.featured,
      source: (h.source as any) || 'manual',
      sourceId: h.sourceId || undefined,
      dataFreshness: h.source === 'demo' ? 'Sample demo listing' : 'Verified property directory',
      lastUpdatedAt: h.lastUpdatedAt ? h.lastUpdatedAt.toISOString() : undefined,
    }));
  }

  async getHotelBySlug(slug: string): Promise<(HotelResult & { rooms: HotelRoomResult[] }) | null> {
    await sleep(350, 600);
    const hotel = await prisma.hotel.findUnique({
      where: { slug },
      include: { rooms: true },
    });

    if (!hotel) return null;

    return {
      id: hotel.id,
      name: hotel.name,
      slug: hotel.slug,
      starRating: hotel.starRating,
      guestRating: hotel.guestRating,
      reviewCount: hotel.reviewCount,
      location: hotel.location,
      city: hotel.city,
      area: hotel.area,
      address: hotel.address,
      description: hotel.description,
      mainImage: hotel.mainImage,
      images: JSON.parse(hotel.images || '[]'),
      amenities: JSON.parse(hotel.amenities || '[]'),
      startingPrice: hotel.startingPrice,
      originalPrice: Math.round(hotel.startingPrice * 1.25),
      featured: hotel.featured,
      rooms: hotel.rooms.map((r) => ({
        id: r.id,
        hotelId: r.hotelId,
        name: r.name,
        bedType: r.bedType,
        maxOccupancy: r.maxOccupancy,
        sizeSqFt: r.sizeSqFt,
        description: r.description,
        amenities: JSON.parse(r.amenities || '[]'),
        pricePerNight: r.pricePerNight,
        originalPrice: r.originalPrice,
        availableCount: r.availableCount,
        images: JSON.parse(r.images || '[]'),
        breakfastIncluded: r.breakfastIncluded,
        freeCancellation: r.freeCancellation,
      })),
    };
  }

  async createBooking(roomId: string, dates: { checkIn: string; checkOut: string }, guest: any) {
    await sleep(500, 800);
    const pnr = generatePnr();
    return {
      bookingReference: pnr,
      success: true,
    };
  }
}

export class MockBusProvider implements BusProvider {
  async searchBuses(params: BusLaunchSearchParams): Promise<BusLaunchTrip[]> {
    await sleep(400, 750);

    const from = params.fromCity || 'Dhaka';
    const to = params.toCity || "Cox's Bazar";

    let allowDemo = true;
    try {
      const cfg = getServerConfig();
      allowDemo = cfg.ALLOW_DEMO_DATA;
    } catch {
      allowDemo = true;
    }

    const cleanCity = (c: string) => {
      const lower = c.toLowerCase().trim();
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

    try {
      const allRoutes = await prisma.transportRoute.findMany({
        where: {
          operator: { vehicleType: 'BUS' },
        },
        include: { operator: true },
      });

      const kFrom = cleanCity(from);
      const kTo = cleanCity(to);

      const dbRoutes = allRoutes.filter((r) => {
        const rFrom = cleanCity(r.fromCity);
        const rTo = cleanCity(r.toCity);
        return rFrom.includes(kFrom) && rTo.includes(kTo);
      });

      if (dbRoutes.length > 0) {
        return dbRoutes.map((r, idx) => {
          const rows: BusLaunchTrip['seatRows'] = [];
          const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
          for (let row = 0; row < 8; row++) {
            const letter = rowLetters[row];
            const rowSeats: BusLaunchTrip['seatRows'][0]['seats'] = [];
            ['1', '2', '3', '4'].forEach((num, sIdx) => {
              const seatNum = `${letter}${num}`;
              const isBooked = (idx * 7 + row * 3 + sIdx) % 4 === 0;
              rowSeats.push({
                seatNumber: seatNum,
                status: isBooked ? ('BOOKED' as const) : ('AVAILABLE' as const),
                fare: r.fareBDT,
              });
            });
            rows.push({ rowNumber: row + 1, seats: rowSeats });
          }

          return {
            id: r.id,
            operator: r.operator.name,
            coachType: r.coachType,
            vehicleType: 'bus' as const,
            departureTime: r.departureTime,
            arrivalTime: r.arrivalTime,
            boardingPoint: r.boardingPoint,
            droppingPoint: r.droppingPoint,
            fareBDT: r.fareBDT,
            availableSeatsCount: 22,
            seatRows: rows,
            source: (r.source as any) || 'manual',
            sourceId: r.operatorId,
            dataFreshness: 'Verified schedule (Transport Department)',
            lastUpdatedAt: r.lastUpdatedAt ? r.lastUpdatedAt.toISOString() : undefined,
          };
        });
      }
    } catch (err) {
      console.error('Error fetching DB bus routes:', err);
    }

    if (!allowDemo) {
      return [];
    }

    const operators = [
      { name: 'Green Line Paribahan', coach: 'Scania Multi-Axle Sleepers', fare: estimateBusSeatFareBDT(from, to, 1.25) },
      { name: 'Shohagh Paribahan', coach: 'Hyundai Universe AC', fare: estimateBusSeatFareBDT(from, to, 1.08) },
      { name: 'Hanif Enterprise', coach: 'Volvo B11R Multi-Axle AC', fare: estimateBusSeatFareBDT(from, to, 1.0) },
      { name: 'Saint Martin Travels', coach: 'Hino 1J AC Deluxe', fare: estimateBusSeatFareBDT(from, to, 0.85) },
      { name: 'Desh Travels', coach: 'Hyundai Noble AC', fare: estimateBusSeatFareBDT(from, to, 0.95) },
    ];

    const departures = ['07:30 AM', '09:00 AM', '01:30 PM', '09:00 PM', '10:30 PM', '11:15 PM'];
    const boardingPoint = getBusTerminalLabel(from, 'boarding');
    const droppingPoint = getBusTerminalLabel(to, 'dropping');

    return operators.map((op, idx) => {
      const depTime = departures[idx % departures.length];
      const rows: BusLaunchTrip['seatRows'] = [];
      const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

      for (let r = 0; r < 8; r++) {
        const letter = rowLetters[r];
        const rowSeats: BusLaunchTrip['seatRows'][0]['seats'] = [];
        ['1', '2', '3', '4'].forEach((num, sIdx) => {
          const seatNum = `${letter}${num}`;
          const isBooked = (idx * 7 + r * 3 + sIdx) % 4 === 0;
          rowSeats.push({
            seatNumber: seatNum,
            status: isBooked ? ('BOOKED' as const) : ('AVAILABLE' as const),
            fare: op.fare,
          });
        });
        rows.push({
          rowNumber: r + 1,
          seats: rowSeats,
        });
      }

      return {
        id: `bus-${idx}-${from}-${to}`,
        operator: op.name,
        coachType: op.coach,
        vehicleType: 'bus' as const,
        departureTime: depTime,
        arrivalTime: '06:00 AM (Next Day)',
        boardingPoint,
        droppingPoint,
        fareBDT: op.fare,
        availableSeatsCount: 22 - idx * 2,
        seatRows: rows,
        source: 'demo',
        dataFreshness: 'Demo schedule (Simulated)',
      };
    });
  }
}

export class MockLaunchProvider implements LaunchProvider {
  async searchLaunches(params: BusLaunchSearchParams): Promise<BusLaunchTrip[]> {
    await sleep(400, 750);

    const from = params.fromCity || 'Dhaka';
    const to = params.toCity || 'Barishal';

    let allowDemo = true;
    try {
      const cfg = getServerConfig();
      allowDemo = cfg.ALLOW_DEMO_DATA;
    } catch {
      allowDemo = true;
    }

    try {
      const dbRoutes = await prisma.transportRoute.findMany({
        where: {
          operator: { vehicleType: 'LAUNCH' },
          fromCity: { contains: from },
          toCity: { contains: to },
        },
        include: { operator: true },
      });

      if (dbRoutes.length > 0) {
        return dbRoutes.map((r, idx) => {
          const cabins: BusLaunchTrip['seatRows'] = [];
          for (let row = 0; row < 6; row++) {
            const cabinList: BusLaunchTrip['seatRows'][0]['seats'] = [];
            for (let c = 1; c <= 4; c++) {
              const cabinNum = `C-${(row + 1) * 10 + c}`;
              const isBooked = (idx * 5 + row * 2 + c) % 3 === 0;
              cabinList.push({
                seatNumber: cabinNum,
                status: isBooked ? ('BOOKED' as const) : ('AVAILABLE' as const),
                fare: r.fareBDT,
              });
            }
            cabins.push({ rowNumber: row + 1, seats: cabinList });
          }

          return {
            id: r.id,
            operator: r.operator.name,
            coachType: r.coachType,
            vehicleType: 'launch' as const,
            departureTime: r.departureTime,
            arrivalTime: r.arrivalTime,
            boardingPoint: r.boardingPoint,
            droppingPoint: r.droppingPoint,
            fareBDT: r.fareBDT,
            availableSeatsCount: 16,
            seatRows: cabins,
            source: (r.source as any) || 'manual',
            sourceId: r.operatorId,
            dataFreshness: 'BIWTA / Operator Verified Schedule',
            lastUpdatedAt: r.lastUpdatedAt ? r.lastUpdatedAt.toISOString() : undefined,
          };
        });
      }
    } catch (err) {
      console.error('Error fetching DB launch routes:', err);
    }

    if (!allowDemo) {
      return [];
    }

    const operators = [
      { name: 'MV Manami', coach: 'Double Engine Ultra Luxury Launch', singleFare: 1400, doubleFare: 2600, vipFare: 6500 },
      { name: 'MV Sundarban 10', coach: 'Multi-Deck Water Palace', singleFare: 1300, doubleFare: 2400, vipFare: 6000 },
      { name: 'MV Adventure 9', coach: 'Modern AC Cruiser', singleFare: 1250, doubleFare: 2300, vipFare: 5500 },
      { name: 'MV Kirtankhola 10', coach: 'Water Cruiser Express', singleFare: 1200, doubleFare: 2200, vipFare: 5200 },
    ];

    return operators.map((op, idx) => {
      const cabins: BusLaunchTrip['seatRows'] = [];
      const deckFloors = ['Deck 2 (VIP)', 'Deck 3 (Cabin Floor)', 'Deck 4 (Balcony Cabin)'];

      for (let r = 0; r < 6; r++) {
        const floor = deckFloors[r % deckFloors.length];
        const cabinList: BusLaunchTrip['seatRows'][0]['seats'] = [];
        for (let c = 1; c <= 4; c++) {
          const cabinNum = `C-${(r + 1) * 10 + c}`;
          const isBooked = (idx * 5 + r * 2 + c) % 3 === 0;
          cabinList.push({
            seatNumber: cabinNum,
            status: isBooked ? ('BOOKED' as const) : ('AVAILABLE' as const),
            fare: c === 1 ? op.vipFare : c <= 3 ? op.doubleFare : op.singleFare,
          });
        }
        cabins.push({
          rowNumber: r + 1,
          seats: cabinList,
        });
      }

      return {
        id: `launch-${idx}-${from}-${to}`,
        operator: op.name,
        coachType: op.coach,
        vehicleType: 'launch' as const,
        departureTime: '08:30 PM',
        arrivalTime: '05:30 AM (Next Day)',
        boardingPoint: 'Sadarghat Launch Terminal, Dhaka',
        droppingPoint: `${to} River Terminal (Ghat)`,
        fareBDT: op.doubleFare,
        availableSeatsCount: 16 - idx * 2,
        seatRows: cabins,
        source: 'demo',
        dataFreshness: 'Demo schedule (Simulated)',
      };
    });
  }
}

export class MockPaymentProvider implements PaymentProvider {
  async initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse> {
    await sleep(500, 900);

    // Test failure scenario: if customer phone or card ends in '0000', simulate payment failure
    const isFailedTest =
      req.customerPhone?.endsWith('0000') ||
      req.cardDetails?.cardNumber?.replace(/\s/g, '').endsWith('0000');

    if (isFailedTest) {
      return {
        success: false,
        transactionId: `FAIL-${Date.now()}`,
        status: 'FAILED',
        message: 'Transaction declined by issuer bank or insufficient wallet balance.',
      };
    }

    const trxPrefix =
      req.method === 'BKASH'
        ? 'TRX-BK'
        : req.method === 'NAGAD'
        ? 'TRX-NG'
        : req.method === 'ROCKET'
        ? 'TRX-RK'
        : 'TRX-CARD';

    const transactionId = `${trxPrefix}${Math.floor(10000000 + Math.random() * 90000000)}`;

    return {
      success: true,
      transactionId,
      status: 'COMPLETED',
      message: `Payment of ${req.currency} ${req.amount.toLocaleString()} received successfully via ${req.method}.`,
    };
  }

  async verifyPayment(transactionId: string) {
    await sleep(300, 500);
    return {
      success: true,
      status: 'COMPLETED',
    };
  }

  async refundPayment(transactionId: string, amount: number) {
    await sleep(400, 700);
    return {
      success: true,
      refundId: `RFD-${Date.now()}`,
    };
  }
}

export class MockNotificationProvider implements NotificationProvider {
  async sendBookingEmail(payload: NotificationPayload) {
    await sleep(200, 400);
    console.log(`[MockNotification] Confirmation EMAIL sent to ${payload.recipientEmail}: Reference ${payload.bookingReference}`);
    return { success: true, messageId: `msg-${Date.now()}@horizonvoyages.com` };
  }

  async sendBookingSms(payload: NotificationPayload) {
    await sleep(200, 400);
    console.log(`[MockNotification] Confirmation SMS sent to ${payload.recipientPhone}: PNR ${payload.bookingReference} confirmed.`);
    return { success: true, smsId: `sms-${Date.now()}` };
  }

  getWhatsAppShareUrl(payload: NotificationPayload): string {
    const text = encodeURIComponent(
      `Hello! My Horizon Voyages booking is confirmed! Reference: ${payload.bookingReference} | ${payload.title} | Amount: BDT ${payload.amount.toLocaleString()}`
    );
    return `https://wa.me/?text=${text}`;
  }
}

export class MockTrainProvider implements TrainProvider {
  async searchTrains(params: TrainSearchParams): Promise<TrainSearchResult[]> {
    await sleep(200, 400);
    const toNorm = (params.toStationCode || '').toLowerCase();
    const fromProfile = resolveCityTransportProfile(params.fromStationCode || 'Dhaka');
    const toProfile = resolveCityTransportProfile(params.toStationCode || 'Chattogram');
    const isOriginDhaka = fromProfile.key === 'dhaka';

    if (!isOriginDhaka) {
      // Regional or connecting Bangladesh Railway corridor from the chosen origin city
      const viaHub =
        fromProfile.key === 'rajshahi' || fromProfile.key === 'bogura' || fromProfile.key === 'rangpur' || fromProfile.key === 'khulna'
          ? 'Dhaka (Kamalapur) Rail Hub'
          : 'Akhaura / Joydebpur Junction';
      const snigdhaFare = Math.max(650, Math.round(estimateBusSeatFareBDT(fromProfile.canonicalCity, toProfile.canonicalCity, 0.72) / 10) * 10);
      const shovanFare = Math.max(340, Math.round((snigdhaFare * 0.52) / 10) * 10);

      const directRouteName =
        fromProfile.key === 'chattogram' && (toNorm.includes('cox') || toNorm.includes('saint'))
          ? "Chattogram–Cox's Bazar Special / Parjotak Express"
          : fromProfile.key === 'chattogram' && (toNorm.includes('sylhet') || toNorm.includes('sreemangal'))
          ? 'Paharika / Udayan Express'
          : fromProfile.key === 'rajshahi' && (toNorm.includes('khulna') || toNorm.includes('sundarban'))
          ? 'Kapotaksha / Sagardari Express'
          : `${fromProfile.canonicalCity} → ${toProfile.canonicalCity} Intercity (via ${viaHub})`;

      return [
        {
          trainNumber: fromProfile.key === 'chattogram' ? '816' : '792',
          trainName: directRouteName,
          origin: getTrainStationLabel(fromProfile.canonicalCity),
          destination: toProfile.trainStation,
          departureTime: '07:00',
          arrivalTime: '17:30',
          runningDays: ['Daily'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: snigdhaFare, vatBDT: Math.round(snigdhaFare * 0.15), availableSeats: 44 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: shovanFare, vatBDT: 0, availableSeats: 98 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
      ];
    }

    if (toNorm.includes('sylhet') || toNorm.includes('sreemangal') || toNorm.includes('syl')) {
      return [
        {
          trainNumber: '709',
          trainName: 'Parabat Express',
          origin: 'Dhaka (Kamalapur)',
          destination: 'Sylhet',
          departureTime: '06:20',
          arrivalTime: '13:00',
          runningDays: ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 719, vatBDT: 108, availableSeats: 38 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 375, vatBDT: 0, availableSeats: 112 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
        {
          trainNumber: '773',
          trainName: 'Kalni Express',
          origin: 'Dhaka (Kamalapur)',
          destination: 'Sylhet',
          departureTime: '14:55',
          arrivalTime: '21:30',
          runningDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 719, vatBDT: 108, availableSeats: 42 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 375, vatBDT: 0, availableSeats: 96 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
      ];
    }

    if (toNorm.includes('cox')) {
      return [
        {
          trainNumber: '813',
          trainName: "Cox's Bazar Express",
          origin: 'Dhaka (Kamalapur)',
          destination: "Cox's Bazar",
          departureTime: '22:30',
          arrivalTime: '06:45',
          runningDays: ['Daily'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 1325, vatBDT: 199, availableSeats: 62 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 695, vatBDT: 0, availableSeats: 140 },
            { className: 'AC Berth', classCode: 'AC_B', fareBDT: 2380, vatBDT: 357, availableSeats: 18 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
        {
          trainNumber: '815',
          trainName: 'Parjotak Express',
          origin: 'Dhaka (Kamalapur)',
          destination: "Cox's Bazar",
          departureTime: '06:15',
          arrivalTime: '14:40',
          runningDays: ['Monday', 'Tuesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 1325, vatBDT: 199, availableSeats: 54 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 695, vatBDT: 0, availableSeats: 118 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
      ];
    }

    if (toNorm.includes('khulna') || toNorm.includes('sundarban')) {
      return [
        {
          trainNumber: '725',
          trainName: 'Sundarban Express',
          origin: 'Dhaka (Kamalapur)',
          destination: 'Khulna',
          departureTime: '08:15',
          arrivalTime: '15:50',
          runningDays: ['Daily'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 955, vatBDT: 143, availableSeats: 44 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 500, vatBDT: 0, availableSeats: 110 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
      ];
    }

    if (toNorm.includes('rajshahi')) {
      return [
        {
          trainNumber: '791',
          trainName: 'Banalata Express',
          origin: 'Dhaka (Kamalapur)',
          destination: 'Rajshahi',
          departureTime: '13:30',
          arrivalTime: '18:05',
          runningDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
          classes: [
            { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 825, vatBDT: 124, availableSeats: 50 },
            { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 425, vatBDT: 0, availableSeats: 120 },
          ],
          source: 'official',
          lastVerifiedAt: '2026-11-16T00:00:00Z',
        },
      ];
    }

    return [
      {
        trainNumber: '701',
        trainName: 'Subarna Express',
        origin: 'Dhaka (Kamalapur)',
        destination: 'Chattogram',
        departureTime: '16:30',
        arrivalTime: '21:50',
        runningDays: ['Saturday', 'Sunday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        classes: [
          { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 725, vatBDT: 109, availableSeats: 48 },
          { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 380, vatBDT: 0, availableSeats: 120 },
        ],
        source: 'official',
        lastVerifiedAt: '2026-11-16T00:00:00Z',
      },
      {
        trainNumber: '787',
        trainName: 'Sonar Bangla Express',
        origin: 'Dhaka (Kamalapur)',
        destination: 'Chattogram',
        departureTime: '07:00',
        arrivalTime: '12:15',
        runningDays: ['Sunday', 'Monday', 'Tuesday', 'Thursday', 'Friday', 'Saturday'],
        classes: [
          { className: 'Snigdha (AC Chair)', classCode: 'SNIGDHA', fareBDT: 785, vatBDT: 118, availableSeats: 36 },
          { className: 'Shovan Chair', classCode: 'S_CHAIR', fareBDT: 405, vatBDT: 0, availableSeats: 95 },
        ],
        source: 'official',
        lastVerifiedAt: '2026-11-16T00:00:00Z',
      },
    ];
  }

  async getAvailability(trainNumber: string, date: string, fromCode: string, toCode: string, seatClass: string) {
    await sleep(150, 300);
    return { available: 24, fareBDT: 725 };
  }

  async holdSeat(params: { trainNumber: string; journeyDate: string; coachName: string; seatNumber: string; passengerNid: string }) {
    await sleep(150, 300);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    return { holdToken: `HOLD-TRN-${Date.now()}`, expiresAt };
  }

  async confirmBooking(holdToken: string, pnr?: string) {
    await sleep(200, 400);
    return { success: true, ticketNumber: pnr || `BR-E-${Date.now().toString().slice(-8)}` };
  }
}

export class MockStorageProvider implements StorageProvider {
  private files = new Map<string, { buffer: Buffer; mimeType: string }>();

  async uploadFile(key: string, buffer: Buffer, mimeType: string) {
    await sleep(50, 100);
    this.files.set(key, { buffer, mimeType });
    return {
      url: `/api/storage/files/${encodeURIComponent(key)}`,
      storagePath: `uploads/${key}`,
    };
  }

  async getSignedUrl(key: string, expiresInSeconds: number = 3600) {
    const expires = Date.now() + expiresInSeconds * 1000;
    return `/api/storage/files/${encodeURIComponent(key)}?expires=${expires}&signature=mock_sig_${key.slice(0, 8)}`;
  }

  async deleteFile(key: string) {
    await sleep(50, 100);
    return this.files.delete(key);
  }
}

