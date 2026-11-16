const assert = require('assert');

// Mock Amadeus Flight Offer Fixture
const amadeusFixture = {
  type: 'flight-offer',
  id: '1',
  source: 'GDS',
  instantTicketingRequired: false,
  nonHomogeneous: false,
  oneWay: true,
  lastTicketingDate: '2026-11-20',
  numberOfBookableSeats: 9,
  itineraries: [
    {
      duration: 'PT1H5M',
      segments: [
        {
          departure: {
            iataCode: 'DAC',
            terminal: '1',
            at: '2026-11-20T10:30:00',
          },
          arrival: {
            iataCode: 'CXB',
            at: '2026-11-20T11:35:00',
          },
          carrierCode: 'BG',
          number: '433',
          aircraft: {
            code: '738',
          },
          duration: 'PT1H5M',
          id: '1',
          numberOfStops: 0,
        },
      ],
    },
  ],
  price: {
    currency: 'BDT',
    total: '4350.00',
    base: '3600.00',
  },
  travelerPricings: [
    {
      travelerId: '1',
      fareOption: 'STANDARD',
      travelerType: 'ADULT',
      price: {
        currency: 'BDT',
        total: '4350.00',
        base: '3600.00',
      },
      fareDetailsBySegment: [
        {
          segmentId: '1',
          cabin: 'ECONOMY',
          class: 'V',
          includedCheckedBags: {
            weight: 20,
            weightUnit: 'KG',
          },
        },
      ],
    },
  ],
};

function parseDuration(isoDuration) {
  const matches = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!matches) return 60;
  const hours = parseInt(matches[1] || '0', 10);
  const minutes = parseInt(matches[2] || '0', 10);
  return hours * 60 + minutes;
}

function mapOffer(offer) {
  const seg = offer.itineraries[0].segments[0];
  const duration = parseDuration(seg.duration);
  const base = parseFloat(offer.price.base);
  const total = parseFloat(offer.price.total);
  const tax = total - base;

  // Apply 3% domestic markup + 150 BDT fee
  const markup = Math.round((base * 3) / 100);
  const serviceFee = 150;
  const customerBase = base + markup;
  const customerTotal = customerBase + tax + serviceFee;

  return {
    flightNumber: `${seg.carrierCode} ${seg.number}`,
    airlineCode: seg.carrierCode,
    fromAirportCode: seg.departure.iataCode,
    toAirportCode: seg.arrival.iataCode,
    durationMinutes: duration,
    customerTotalPrice: customerTotal,
    baggageKg: offer.travelerPricings[0].fareDetailsBySegment[0].includedCheckedBags.weight,
  };
}

console.log('--- RUNNING AMADEUS MAPPER & PRICING TESTS ---');

const mapped = mapOffer(amadeusFixture);

// Test 1: Flight Identification
assert.strictEqual(mapped.flightNumber, 'BG 433');
assert.strictEqual(mapped.fromAirportCode, 'DAC');
assert.strictEqual(mapped.toAirportCode, 'CXB');
console.log('✓ Test 1 Passed: Carrier, flight number, and route mapped accurately (BG 433: DAC -> CXB)');

// Test 2: ISO Duration Parser
assert.strictEqual(mapped.durationMinutes, 65, 'PT1H5M should equal 65 minutes');
console.log('✓ Test 2 Passed: ISO duration PT1H5M parsed to 65 minutes');

// Test 3: Baggage Allowance
assert.strictEqual(mapped.baggageKg, 20);
console.log('✓ Test 3 Passed: 20 KG baggage allowance extracted from fare details');

// Test 4: Markup & Service Fee Application
// base: 3600, 3% markup: 108 -> customerBase = 3708, tax = 750, fee = 150 -> total = 4608
assert.strictEqual(mapped.customerTotalPrice, 4608, 'Base 3600 + 3% (108) + Tax 750 + Fee 150 = 4608');
console.log(`✓ Test 4 Passed: Customer total price accurately marked up: ৳${mapped.customerTotalPrice}`);

console.log('All Amadeus mapper tests passed successfully!\n');
