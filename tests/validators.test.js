const assert = require('assert');
const { z } = require('zod');

// Inline validation logic matching lib/validators.ts for standalone node testing
const flightSearchSchema = z.object({
  tripType: z.enum(['oneWay', 'roundTrip', 'multiCity']).default('oneWay'),
  fromAirport: z.string().min(3),
  toAirport: z.string().min(3),
  departureDate: z.string().min(1),
  returnDate: z.string().optional(),
}).refine(
  (data) => {
    if (data.tripType === 'roundTrip' && !data.returnDate) return false;
    return true;
  },
  { message: 'Return date is required for round trips' }
).refine(
  (data) => data.fromAirport !== data.toAirport,
  { message: 'Departure and arrival cannot be the same' }
);

const travelerSchema = z.object({
  title: z.enum(['MR', 'MRS', 'MS', 'MSTR', 'MISS']),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  dateOfBirth: z.string().min(1),
});

console.log('--- RUNNING VALIDATOR TESTS ---');

// Test 1: Valid One-Way Flight Search
const validSearch = flightSearchSchema.safeParse({
  tripType: 'oneWay',
  fromAirport: 'DAC',
  toAirport: 'CXB',
  departureDate: '2026-11-20',
});
assert.strictEqual(validSearch.success, true, 'Valid flight search should succeed');
console.log('✓ Test 1 Passed: Valid flight search succeeds');

// Test 2: Identical Origin and Destination Should Fail
const invalidAirports = flightSearchSchema.safeParse({
  tripType: 'oneWay',
  fromAirport: 'DAC',
  toAirport: 'DAC',
  departureDate: '2026-11-20',
});
assert.strictEqual(invalidAirports.success, false, 'Same origin and destination must fail');
console.log('✓ Test 2 Passed: Identical origin & destination caught');

// Test 3: Round Trip Without Return Date Should Fail
const missingReturn = flightSearchSchema.safeParse({
  tripType: 'roundTrip',
  fromAirport: 'DAC',
  toAirport: 'CXB',
  departureDate: '2026-11-20',
});
assert.strictEqual(missingReturn.success, false, 'Round trip without return date must fail');
console.log('✓ Test 3 Passed: Missing round trip return date caught');

// Test 4: Valid Traveler
const validTraveler = travelerSchema.safeParse({
  title: 'MR',
  firstName: 'Tanvir',
  lastName: 'Ahmed',
  dateOfBirth: '1992-05-14',
});
assert.strictEqual(validTraveler.success, true, 'Valid traveler details should pass');
console.log('✓ Test 4 Passed: Valid traveler schema passes');

console.log('All validator tests passed successfully!\n');
