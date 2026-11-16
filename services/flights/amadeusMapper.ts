import { FlightResult } from '../interfaces';
import { PricingEngine } from '@/lib/pricingEngine';

const AIRLINE_NAMES: Record<string, string> = {
  BG: 'Biman Bangladesh Airlines',
  BS: 'US-Bangla Airlines',
  VQ: 'Novoair',
  EK: 'Emirates',
  SQ: 'Singapore Airlines',
  QR: 'Qatar Airways',
  SV: 'Saudia',
  FZ: 'flydubai',
  MH: 'Malaysia Airlines',
  TG: 'Thai Airways',
  TK: 'Turkish Airlines',
  KU: 'Kuwait Airways',
};

const CITY_LOOKUP: Record<string, string> = {
  DAC: 'Dhaka',
  CXB: "Cox's Bazar",
  ZYL: 'Sylhet',
  CGP: 'Chattogram',
  SPD: 'Saidpur',
  JSR: 'Jashore',
  BZL: 'Barishal',
  RJH: 'Rajshahi',
  DXB: 'Dubai',
  BKK: 'Bangkok',
  SIN: 'Singapore',
  KUL: 'Kuala Lumpur',
  LHR: 'London Heathrow',
  JED: 'Jeddah',
  MED: 'Madinah',
};

function parseDurationMinutes(isoDuration: string): number {
  // e.g. "PT2H15M" or "PT55M"
  const matches = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!matches) return 60;
  const hours = parseInt(matches[1] || '0', 10);
  const minutes = parseInt(matches[2] || '0', 10);
  return hours * 60 + minutes;
}

export function mapAmadeusFlightOffer(offer: any): FlightResult {
  const firstItinerary = offer.itineraries?.[0];
  const firstSegment = firstItinerary?.segments?.[0];
  const lastSegment = firstItinerary?.segments?.[firstItinerary.segments.length - 1];

  const airlineCode = firstSegment?.carrierCode || 'BG';
  const airlineName = AIRLINE_NAMES[airlineCode] || `${airlineCode} Airlines`;
  const flightNumber = `${airlineCode} ${firstSegment?.number || '101'}`;

  const fromCode = firstSegment?.departure?.iataCode || 'DAC';
  const toCode = lastSegment?.arrival?.iataCode || 'CXB';
  const fromCity = CITY_LOOKUP[fromCode] || fromCode;
  const toCity = CITY_LOOKUP[toCode] || toCode;

  const depTime = firstSegment?.departure?.at
    ? firstSegment.departure.at.split('T')[1].slice(0, 5)
    : '08:00';
  const arrTime = lastSegment?.arrival?.at
    ? lastSegment.arrival.at.split('T')[1].slice(0, 5)
    : '09:05';

  const durationMinutes = firstItinerary?.duration
    ? parseDurationMinutes(firstItinerary.duration)
    : 65;

  const stops = Math.max(0, (firstItinerary?.segments?.length || 1) - 1);

  // Pricing & Currency Conversion
  const rawBase = parseFloat(offer.price?.base || '3500');
  const rawTotal = parseFloat(offer.price?.total || '4225');
  const rawTax = Math.max(0, rawTotal - rawBase);

  const isDomestic =
    ['DAC', 'CXB', 'ZYL', 'CGP', 'SPD', 'JSR', 'BZL', 'RJH'].includes(fromCode) &&
    ['DAC', 'CXB', 'ZYL', 'CGP', 'SPD', 'JSR', 'BZL', 'RJH'].includes(toCode);

  const calculated = PricingEngine.calculateFlightPrice({
    baseFareBdt: Math.round(rawBase),
    taxBdt: Math.round(rawTax),
    isDomestic,
  });

  const segments = (firstItinerary?.segments || []).map((seg: any, idx: number) => ({
    segmentNumber: idx + 1,
    airline: AIRLINE_NAMES[seg.carrierCode] || seg.carrierCode,
    flightNumber: `${seg.carrierCode} ${seg.number}`,
    origin: seg.departure?.iataCode || '',
    destination: seg.arrival?.iataCode || '',
    depTime: seg.departure?.at ? seg.departure.at.split('T')[1].slice(0, 5) : '08:00',
    arrTime: seg.arrival?.at ? seg.arrival.at.split('T')[1].slice(0, 5) : '09:00',
    duration: seg.duration ? `${parseDurationMinutes(seg.duration)}m` : '60m',
    aircraft: seg.aircraft?.code ? `Aircraft ${seg.aircraft.code}` : 'Boeing 737-800',
  }));

  const baggageAllowance =
    offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.includedCheckedBags?.weight || 20;

  return {
    id: offer.id || `AMA-${airlineCode}-${Date.now()}`,
    flightNumber,
    airlineCode,
    airlineName,
    fromAirportCode: fromCode,
    fromCity,
    toAirportCode: toCode,
    toCity,
    departureTime: depTime,
    arrivalTime: arrTime,
    durationMinutes,
    stops,
    baggageKg: baggageAllowance,
    refundable: !offer.pricingOptions?.refundableFare === false,
    basePrice: calculated.customerBasePrice,
    taxPrice: calculated.customerTaxPrice,
    totalPrice: calculated.customerTotalPrice,
    cabinClass: offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin || 'ECONOMY',
    seatsAvailable: offer.numberOfBookableSeats || 9,
    aircraft: firstSegment?.aircraft?.code ? `Boeing ${firstSegment.aircraft.code}` : 'Boeing 737-800',
    itinerary: segments.length > 0 ? segments : [
      {
        segmentNumber: 1,
        airline: airlineName,
        flightNumber,
        origin: fromCode,
        destination: toCode,
        depTime,
        arrTime,
        duration: `${durationMinutes}m`,
        aircraft: 'Boeing 737-800',
      },
    ],
    fareRules: {
      cancellationFee: isDomestic ? 1000 : 5000,
      dateChangeFee: isDomestic ? 500 : 2500,
      handBaggage: '7 kg carry-on luggage included',
      checkInBaggage: `${baggageAllowance} kg standard checked baggage included`,
    },
  };
}
