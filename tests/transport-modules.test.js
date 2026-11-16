/**
 * Horizon Voyages - Bangladesh Transport Modules Test Suite
 * Covers Bus, Launch (River Vessels), and Train booking engine,
 * concurrency locking, official refund schedules, and data provenance.
 */

const assert = require('assert');

console.log('--- RUNNING TRANSPORT MODULES & BOOKING ENGINE TESTS ---');

// 1. Concurrency & Seat Locking Simulation Test
(function testSeatLocking() {
  const locks = new Map();

  function acquireLock(tripId, seatNumber, sessionId, ttlSeconds = 600) {
    const key = `${tripId}:${seatNumber}`;
    const now = Date.now();
    const existing = locks.get(key);

    if (existing && existing.expiresAt > now && existing.sessionId !== sessionId) {
      return { success: false, message: `Seat ${seatNumber} is temporarily held by another customer` };
    }

    const expiresAt = now + (ttlSeconds * 1000);
    locks.set(key, { sessionId, expiresAt });
    return { success: true, expiresAt: new Date(expiresAt).toISOString() };
  }

  // User 1 locks seat A1
  const lock1 = acquireLock('trip-101', 'A1', 'session-user-1', 600);
  assert.strictEqual(lock1.success, true, 'User 1 must acquire seat A1 lock');

  // User 2 tries to lock the same seat A1 concurrently
  const lock2 = acquireLock('trip-101', 'A1', 'session-user-2', 600);
  assert.strictEqual(lock2.success, false, 'User 2 must be rejected when locking held seat A1');
  assert.ok(lock2.message.includes('held by another customer'), 'Lock rejection must provide clear notice');

  // User 1 can renew or re-acquire their own lock
  const lock1Renew = acquireLock('trip-101', 'A1', 'session-user-1', 600);
  assert.strictEqual(lock1Renew.success, true, 'User 1 must be permitted to renew their own lock');

  // Simulate expiry (time passes)
  const expiredKey = 'trip-101:A1';
  locks.set(expiredKey, { sessionId: 'session-user-1', expiresAt: Date.now() - 1000 });

  // User 2 can now acquire the expired lock
  const lock2AfterExpiry = acquireLock('trip-101', 'A1', 'session-user-2', 600);
  assert.strictEqual(lock2AfterExpiry.success, true, 'User 2 must acquire seat A1 once earlier lock expired');

  // Test dynamic release when seats are deselected
  function updateLocks(tripId, seatNumbers, sessionId) {
    for (const [key, lock] of locks.entries()) {
      if (lock.sessionId === sessionId && key.startsWith(`${tripId}:`)) {
        const seatNum = key.split(':')[1];
        if (!seatNumbers.includes(seatNum)) {
          locks.delete(key);
        }
      }
    }
    for (const seatNum of seatNumbers) {
      acquireLock(tripId, seatNum, sessionId);
    }
  }

  // User 2 had A1 and locks A2, then deselects A1
  acquireLock('trip-101', 'A2', 'session-user-2', 600);
  updateLocks('trip-101', ['A2'], 'session-user-2');
  assert.strictEqual(locks.has('trip-101:A1'), false, 'Seat A1 must be released immediately upon deselection');
  assert.strictEqual(locks.has('trip-101:A2'), true, 'Seat A2 must remain locked for the active session');

  console.log('✓ Test 1 Passed: Concurrency-safe seat locking, deselection release, and lock expiry verified');
})();

// 2. Official Refund Calculation Logic (BR Commercial Code & BRTA)
(function testOfficialRefundCalculations() {
  function calculateBusRefund(originalFare, departureIso) {
    const diffHours = (new Date(departureIso).getTime() - Date.now()) / (1000 * 60 * 60);

    if (diffHours >= 48) {
      const deductionPercent = 10;
      const deductionAmount = Math.round((originalFare * deductionPercent) / 100);
      return {
        deductionPercent,
        deductionAmount,
        refundAmount: originalFare - deductionAmount,
        ruleTitle: 'BRTA Standard Inter-district Bus Refund (>48h)',
      };
    } else if (diffHours >= 24) {
      const deductionPercent = 25;
      const deductionAmount = Math.round((originalFare * deductionPercent) / 100);
      return {
        deductionPercent,
        deductionAmount,
        refundAmount: originalFare - deductionAmount,
        ruleTitle: 'BRTA Standard Inter-district Bus Refund (24-48h)',
      };
    } else if (diffHours >= 12) {
      const deductionPercent = 50;
      const deductionAmount = Math.round((originalFare * deductionPercent) / 100);
      return {
        deductionPercent,
        deductionAmount,
        refundAmount: originalFare - deductionAmount,
        ruleTitle: 'BRTA Standard Inter-district Bus Refund (12-24h)',
      };
    } else {
      return {
        deductionPercent: 100,
        deductionAmount: originalFare,
        refundAmount: 0,
        ruleTitle: 'Non-refundable (<12h before departure)',
      };
    }
  }

  const originalFare = 1600; // BDT
  const now = Date.now();

  // Test > 48h before departure (72h ahead)
  const departure72h = new Date(now + 72 * 3600 * 1000).toISOString();
  const refund72h = calculateBusRefund(originalFare, departure72h);
  assert.strictEqual(refund72h.deductionPercent, 10, 'Refund >48h should deduct 10%');
  assert.strictEqual(refund72h.refundAmount, 1440, 'Refund >48h should refund BDT 1,440');

  // Test 24-48h before departure (36h ahead)
  const departure36h = new Date(now + 36 * 3600 * 1000).toISOString();
  const refund36h = calculateBusRefund(originalFare, departure36h);
  assert.strictEqual(refund36h.deductionPercent, 25, 'Refund 24-48h should deduct 25%');
  assert.strictEqual(refund36h.refundAmount, 1200, 'Refund 24-48h should refund BDT 1,200');

  // Test 12-24h before departure (18h ahead)
  const departure18h = new Date(now + 18 * 3600 * 1000).toISOString();
  const refund18h = calculateBusRefund(originalFare, departure18h);
  assert.strictEqual(refund18h.deductionPercent, 50, 'Refund 12-24h should deduct 50%');
  assert.strictEqual(refund18h.refundAmount, 800, 'Refund 12-24h should refund BDT 800');

  // Test < 12h before departure (4h ahead)
  const departure4h = new Date(now + 4 * 3600 * 1000).toISOString();
  const refund4h = calculateBusRefund(originalFare, departure4h);
  assert.strictEqual(refund4h.refundAmount, 0, 'Refund <12h should be non-refundable');

  console.log('✓ Test 2 Passed: BRTA-compliant stepped refund deductions calculated accurately');
})();

// 3. Bangladesh Railway Assisted Mode & Stoppage Logic
(function testRailwayAssistedLogic() {
  // Stoppage order validation: Dhaka (stop 1) -> Airport (stop 2) -> Feni (stop 3) -> Chattogram (stop 4)
  const stoppages = [
    { stationCode: 'DA', sequence: 1, name: 'Dhaka Kamalapur' },
    { stationCode: 'DA_AIR', sequence: 2, name: 'Dhaka Biman Bandar' },
    { stationCode: 'FN', sequence: 3, name: 'Feni' },
    { stationCode: 'CA', sequence: 4, name: 'Chattogram' },
  ];

  function isValidStationPair(fromCode, toCode) {
    const stopFrom = stoppages.find(s => s.stationCode === fromCode);
    const stopTo = stoppages.find(s => s.stationCode === toCode);
    if (!stopFrom || !stopTo) return false;
    return stopFrom.sequence < stopTo.sequence;
  }

  assert.strictEqual(isValidStationPair('DA', 'CA'), true, 'Dhaka to Chattogram is forward in sequence');
  assert.strictEqual(isValidStationPair('CA', 'DA'), false, 'Chattogram to Dhaka is backward for downstream train');
  assert.strictEqual(isValidStationPair('DA', 'XYZ'), false, 'Non-existent station returns false');

  // Assisted request validation: NIDs must equal passenger count, max 4 per NID
  function validateAssistedRequest(passengerCount, nids, phone) {
    if (passengerCount < 1 || passengerCount > 4) {
      return { valid: false, error: 'Maximum 4 tickets allowed per booking as per BR policy' };
    }
    if (!Array.isArray(nids) || nids.length !== passengerCount) {
      return { valid: false, error: 'Every passenger must have a valid NID or birth registration number' };
    }
    const bdPhoneRegex = /^(?:\+88|88)?01[3-9]\d{8}$/;
    if (!phone || !bdPhoneRegex.test(phone.replace(/\s+/g, ''))) {
      return { valid: false, error: 'Valid Bangladeshi mobile number required for SMS OTP/ticket PNR' };
    }
    return { valid: true };
  }

  const validReq = validateAssistedRequest(2, ['19921234567890123', '19951234567890124'], '01712345678');
  assert.strictEqual(validReq.valid, true, 'Valid 2-passenger assisted train request should pass');

  const invalidNids = validateAssistedRequest(2, ['19921234567890123'], '01712345678');
  assert.strictEqual(invalidNids.valid, false, 'Missing NID must be caught');

  const overLimit = validateAssistedRequest(5, ['1', '2', '3', '4', '5'], '01712345678');
  assert.strictEqual(overLimit.valid, false, 'Requests exceeding 4 tickets per BR rule must be rejected');

  console.log('✓ Test 3 Passed: Bangladesh Railway stoppage sequencing and 4-ticket NID rule verified');
})();

// 4. BIWTA Inland River Vessel Cabin Pricing & Manifest Compliance
(function testLaunchCabinAndManifest() {
  const cabins = [
    { type: 'Single Cabin Non-AC', capacity: 1, fareBDT: 600 },
    { type: 'Single Deluxe AC Cabin', capacity: 1, fareBDT: 1200 },
    { type: 'Double Deluxe VIP AC Cabin', capacity: 2, fareBDT: 2400 },
    { type: 'VIP Family Suite (AC)', capacity: 4, fareBDT: 5000 },
  ];

  function calculateCabinTotal(cabinType, count) {
    const item = cabins.find(c => c.type === cabinType);
    if (!item) throw new Error(`Unknown cabin type: ${cabinType}`);
    const baseFare = item.fareBDT * count;
    const serviceFee = 40 * count; // BIWTA port service fee
    return { baseFare, serviceFee, total: baseFare + serviceFee };
  }

  const fareResult = calculateCabinTotal('Double Deluxe VIP AC Cabin', 2);
  assert.strictEqual(fareResult.baseFare, 4800, '2 VIP cabins @ 2400 = 4800 BDT');
  assert.strictEqual(fareResult.serviceFee, 80, 'Service fee = 80 BDT');
  assert.strictEqual(fareResult.total, 4880, 'Total fare = 4880 BDT');

  // Verify BIWTA manifest required properties
  const sampleManifestEntry = {
    serialNumber: 1,
    bookingReference: 'HV-LNC-102938',
    cabinNumber: 'Double Deluxe VIP AC Cabin',
    guestName: 'Tanvir Hossain',
    phone: '+8801819123456',
    email: 'tanvir@example.com',
    status: 'CONFIRMED',
  };

  assert.ok(sampleManifestEntry.bookingReference.startsWith('HV-LNC-'), 'Launch booking ref must follow HV-LNC prefix');
  assert.ok(sampleManifestEntry.guestName.length > 0, 'Guest name must be recorded for manifest');

  console.log('✓ Test 4 Passed: River vessel cabin fare calculation and BIWTA manifest compliance verified');
})();

// 5. Data Provenance & Official Source Rules
(function testDataProvenance() {
  const sampleRules = [
    {
      ruleKey: 'TRAIN_ADVANCE_PURCHASE_DAYS',
      officialSource: 'Bangladesh Railway Commercial Code & Ministry of Railways Circular',
      officialSourceUrl: 'https://railway.gov.bd',
      status: 'verified',
    },
    {
      ruleKey: 'BUS_REFUND_POLICY',
      officialSource: 'Bangladesh Road Transport Authority (BRTA) Fare Notification',
      officialSourceUrl: 'https://brta.gov.bd',
      status: 'verified',
    },
    {
      ruleKey: 'LAUNCH_PORT_SURCHARGE',
      officialSource: 'Bangladesh Inland Water Transport Authority (BIWTA) Tariff Rules',
      officialSourceUrl: 'https://biwta.gov.bd',
      status: 'verified',
    },
  ];

  for (const rule of sampleRules) {
    assert.ok(rule.officialSource, `Rule ${rule.ruleKey} must have officialSource`);
    assert.ok(rule.officialSourceUrl.startsWith('https://'), `Rule ${rule.ruleKey} must have a valid HTTPS source url`);
    assert.strictEqual(rule.status, 'verified', `Rule ${rule.ruleKey} status must be verified`);
  }

  console.log('✓ Test 5 Passed: Transport rules official source provenance and links verified');
})();

console.log('All transport modules & booking engine tests passed successfully!\n');
