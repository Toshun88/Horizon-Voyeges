/**
 * Horizon Voyages - Staff Counter System Test Suite
 * Validates denomination cash counting, change calculation, staff PIN security,
 * shift variance, stepped refund rules, corporate credit limits, and commission calculations.
 */

const assert = require('assert');
const crypto = require('crypto');

console.log('--- RUNNING STAFF COUNTER SYSTEM TEST SUITE ---');

// ============================================================================
// 1. DENOMINATION CASH MATH & CHANGE CALCULATION
// ============================================================================

function calculateDenominationTotalPaisa(d) {
  let bdt = 0;
  bdt += (d.notes1000 || 0) * 1000;
  bdt += (d.notes500 || 0) * 500;
  bdt += (d.notes200 || 0) * 200;
  bdt += (d.notes100 || 0) * 100;
  bdt += (d.notes50 || 0) * 50;
  bdt += (d.notes20 || 0) * 20;
  bdt += (d.notes10 || 0) * 10;
  bdt += (d.coins5 || 0) * 5;
  bdt += (d.coins2 || 0) * 2;
  bdt += (d.coins1 || 0) * 1;
  return bdt * 100; // Integer Paisa
}

function calculateChange(amountDuePaisa, amountReceivedPaisa) {
  if (amountReceivedPaisa < amountDuePaisa) {
    return { changeDuePaisa: 0, changeDueBDT: 0, insufficient: true, exact: false };
  }
  const changePaisa = amountReceivedPaisa - amountDuePaisa;
  let remainingBDT = Math.floor(changePaisa / 100);

  const breakdown = {
    notes1000: 0,
    notes500: 0,
    notes200: 0,
    notes100: 0,
    notes50: 0,
    notes20: 0,
    notes10: 0,
    coins5: 0,
    coins2: 0,
    coins1: 0,
  };

  const denoms = [
    { key: 'notes1000', val: 1000 },
    { key: 'notes500', val: 500 },
    { key: 'notes200', val: 200 },
    { key: 'notes100', val: 100 },
    { key: 'notes50', val: 50 },
    { key: 'notes20', val: 20 },
    { key: 'notes10', val: 10 },
    { key: 'coins5', val: 5 },
    { key: 'coins2', val: 2 },
    { key: 'coins1', val: 1 },
  ];

  for (const d of denoms) {
    if (remainingBDT >= d.val) {
      const count = Math.floor(remainingBDT / d.val);
      breakdown[d.key] = count;
      remainingBDT %= d.val;
    }
  }

  return {
    changeDuePaisa: changePaisa,
    changeDueBDT: changePaisa / 100,
    breakdown,
    insufficient: false,
    exact: changePaisa === 0,
  };
}

// Test 1.1: Exact denomination sum
const drawerCount = {
  notes1000: 15, // ৳ 15,000
  notes500: 10,  // ৳ 5,000
  notes200: 5,   // ৳ 1,000
  notes100: 20,  // ৳ 2,000
  notes50: 10,   // ৳ 500
  notes20: 10,   // ৳ 200
  notes10: 15,   // ৳ 150
  coins5: 6,     // ৳ 30
  coins2: 5,     // ৳ 10
  coins1: 10,    // ৳ 10
};
// Total = 15000 + 5000 + 1000 + 2000 + 500 + 200 + 150 + 30 + 10 + 10 = ৳ 23,900
const totalPaisa = calculateDenominationTotalPaisa(drawerCount);
assert.strictEqual(totalPaisa, 2390000, 'Drawer total must equal 2,390,000 paisa (৳ 23,900)');
console.log('✓ Test 1.1 Passed: Denomination counting integer paisa math verified');

// Test 1.2: Change calculation and breakdown
const fareDuePaisa = 165000; // ৳ 1,650
const cashReceivedPaisa = 200000; // ৳ 2,000
const changeRes = calculateChange(fareDuePaisa, cashReceivedPaisa);
assert.strictEqual(changeRes.insufficient, false);
assert.strictEqual(changeRes.changeDueBDT, 350, 'Change must be ৳ 350');
assert.strictEqual(changeRes.breakdown.notes200, 1, 'Should dispense 1x ৳200');
assert.strictEqual(changeRes.breakdown.notes100, 1, 'Should dispense 1x ৳100');
assert.strictEqual(changeRes.breakdown.notes50, 1, 'Should dispense 1x ৳50');

// Test 1.3: Insufficient cash check
const shortCash = calculateChange(165000, 150000);
assert.strictEqual(shortCash.insufficient, true, 'Short cash must be flagged');
console.log('✓ Test 1.2 & 1.3 Passed: Change calculation and optimal denomination dispensing verified');

// ============================================================================
// 2. STAFF QUICK PIN & SUPERVISOR AUTHORIZATION
// ============================================================================

function hashPin(pin) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
  return `$scrypt$N=16384,r=8,p=1$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function verifyPin(pin, storedHash) {
  if (!storedHash || !storedHash.startsWith('$scrypt$')) return false;
  try {
    const parts = storedHash.split('$');
    if (parts.length !== 5) return false;
    const salt = Buffer.from(parts[3], 'hex');
    const expected = Buffer.from(parts[4], 'hex');
    const actual = crypto.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

// Test 2.1: PIN hashing and verification
const pin = '1234';
const hashedPin = hashPin(pin);
assert.strictEqual(verifyPin('1234', hashedPin), true, 'Correct PIN must verify');
assert.strictEqual(verifyPin('4321', hashedPin), false, 'Wrong PIN must fail');
console.log('✓ Test 2.1 Passed: Quick counter 4-digit PIN scrypt verification verified');

// ============================================================================
// 3. SHIFT CASH VARIANCE & SUPERVISOR THRESHOLD
// ============================================================================

function evaluateShiftClose(expectedCashPaisa, countedCashPaisa, varianceReason, supervisorPinProvided) {
  const variancePaisa = countedCashPaisa - expectedCashPaisa;
  const isVariance = variancePaisa !== 0;
  const isHighVariance = Math.abs(variancePaisa) > 50000; // > ৳500

  if (isVariance && (!varianceReason || varianceReason.trim().length < 5)) {
    return { allowed: false, error: 'VARIANCE_REASON_REQUIRED' };
  }

  if (isHighVariance && !supervisorPinProvided) {
    return { allowed: false, error: 'SUPERVISOR_PIN_REQUIRED' };
  }

  return { allowed: true, variancePaisa, varianceBDT: variancePaisa / 100 };
}

// Test 3.1: Zero variance passes cleanly
const resZero = evaluateShiftClose(500000, 500000, '', false);
assert.strictEqual(resZero.allowed, true);
assert.strictEqual(resZero.variancePaisa, 0);

// Test 3.2: Minor variance (< ৳500) requires reason
const resMinorWithoutReason = evaluateShiftClose(500000, 510000, '', false);
assert.strictEqual(resMinorWithoutReason.allowed, false);
assert.strictEqual(resMinorWithoutReason.error, 'VARIANCE_REASON_REQUIRED');

const resMinorWithReason = evaluateShiftClose(500000, 510000, 'Customer left small coin change', false);
assert.strictEqual(resMinorWithReason.allowed, true);
assert.strictEqual(resMinorWithReason.varianceBDT, 100);

// Test 3.3: High variance (> ৳500) requires supervisor approval
const resHighWithoutSup = evaluateShiftClose(500000, 600000, 'Discrepancy in cash bag', false);
assert.strictEqual(resHighWithoutSup.allowed, false);
assert.strictEqual(resHighWithoutSup.error, 'SUPERVISOR_PIN_REQUIRED');

const resHighWithSup = evaluateShiftClose(500000, 600000, 'Discrepancy in cash bag verified by Manager', true);
assert.strictEqual(resHighWithSup.allowed, true);
console.log('✓ Test 3 Passed: Shift cash variance calculation and supervisor approval threshold verified');

// ============================================================================
// 4. STEPPED CANCELLATION REFUND RULES (BRTA COMPLIANCE)
// ============================================================================

function calculateBusRefund(totalFarePaisa, departureTimeMs, requestTimeMs = Date.now()) {
  const hoursUntilDeparture = (departureTimeMs - requestTimeMs) / (1000 * 60 * 60);
  let deductionPercent = 10; // Default > 48 hours

  if (hoursUntilDeparture < 12) {
    deductionPercent = 100; // Non-refundable
  } else if (hoursUntilDeparture < 24) {
    deductionPercent = 50;  // 50% deduction
  } else if (hoursUntilDeparture < 48) {
    deductionPercent = 25;  // 25% deduction
  } else {
    deductionPercent = 10;  // 10% deduction
  }

  const deductionPaisa = Math.round((totalFarePaisa * deductionPercent) / 100);
  const refundPaisa = Math.max(0, totalFarePaisa - deductionPaisa);

  return {
    deductionPercent,
    deductionPaisa,
    refundPaisa,
    refundBDT: refundPaisa / 100,
  };
}

// Test 4.1: > 48 hours notice = 10% deduction
const nowMs = 1794825000000;
const farePaisa = 160000; // ৳ 1,600
const ref48h = calculateBusRefund(farePaisa, nowMs + 50 * 3600 * 1000, nowMs);
assert.strictEqual(ref48h.deductionPercent, 10);
assert.strictEqual(ref48h.refundBDT, 1440); // ৳ 1,600 - ৳ 160 = ৳ 1,440

// Test 4.2: 24-48 hours notice = 25% deduction
const ref24h = calculateBusRefund(farePaisa, nowMs + 30 * 3600 * 1000, nowMs);
assert.strictEqual(ref24h.deductionPercent, 25);
assert.strictEqual(ref24h.refundBDT, 1200); // ৳ 1,600 - ৳ 400 = ৳ 1,200

// Test 4.3: 12-24 hours notice = 50% deduction
const ref12h = calculateBusRefund(farePaisa, nowMs + 18 * 3600 * 1000, nowMs);
assert.strictEqual(ref12h.deductionPercent, 50);
assert.strictEqual(ref12h.refundBDT, 800); // ৳ 1,600 - ৳ 800 = ৳ 800

// Test 4.4: < 12 hours notice = Non-refundable
const refUnder12h = calculateBusRefund(farePaisa, nowMs + 6 * 3600 * 1000, nowMs);
assert.strictEqual(refUnder12h.deductionPercent, 100);
assert.strictEqual(refUnder12h.refundBDT, 0);
console.log('✓ Test 4 Passed: Stepped BRTA cancellation refund calculations verified');

// ============================================================================
// 5. CORPORATE B2B CREDIT LIMIT ENFORCEMENT
// ============================================================================

function authorizeCorporateCreditSale(creditLimitPaisa, usedCreditPaisa, saleAmountPaisa) {
  const availableCreditPaisa = creditLimitPaisa - usedCreditPaisa;
  if (saleAmountPaisa > availableCreditPaisa) {
    return {
      allowed: false,
      error: 'CREDIT_LIMIT_EXCEEDED',
      availableCreditPaisa,
    };
  }
  return {
    allowed: true,
    newUsedCreditPaisa: usedCreditPaisa + saleAmountPaisa,
    availableCreditPaisa: availableCreditPaisa - saleAmountPaisa,
  };
}

// Test 5.1: Credit approved within limit
const limitPaisa = 100000000; // ৳ 1,000,000
const usedPaisa = 20000000;   // ৳ 200,000 used
const salePaisa = 5000000;    // ৳ 50,000 purchase
const creditApprove = authorizeCorporateCreditSale(limitPaisa, usedPaisa, salePaisa);
assert.strictEqual(creditApprove.allowed, true);
assert.strictEqual(creditApprove.newUsedCreditPaisa, 25000000);

// Test 5.2: Credit blocked if purchase exceeds limit
const oversizedSale = 85000000; // ৳ 850,000 purchase (available is ৳ 800,000)
const creditBlock = authorizeCorporateCreditSale(limitPaisa, usedPaisa, oversizedSale);
assert.strictEqual(creditBlock.allowed, false);
assert.strictEqual(creditBlock.error, 'CREDIT_LIMIT_EXCEEDED');
console.log('✓ Test 5 Passed: Corporate B2B credit limit authorization verified');

// ============================================================================
// 6. STAFF COMMISSION BY VERTICAL
// ============================================================================

function calculateStaffCommission(productType, baseFarePaisa, defaultRatePercent = 1.5) {
  if (productType === 'TRAIN') {
    return { commissionPaisa: 2000, ratePercent: 0, fixed: true }; // Fixed ৳20
  }
  const rates = {
    BUS: 2.0,
    LAUNCH: 2.0,
    FLIGHT: 1.0,
    HOTEL: 3.0,
    PACKAGE: 4.0,
    VISA: 5.0,
    OTHER: defaultRatePercent,
  };
  const rate = rates[productType] || defaultRatePercent;
  const commissionPaisa = Math.round((baseFarePaisa * rate) / 100);
  return { commissionPaisa, ratePercent: rate, fixed: false };
}

// Test 6.1: Commission calculations
assert.strictEqual(calculateStaffCommission('BUS', 160000).commissionPaisa, 3200); // 2% of ৳1,600 = ৳32
assert.strictEqual(calculateStaffCommission('HOTEL', 750000).commissionPaisa, 22500); // 3% of ৳7,500 = ৳225
assert.strictEqual(calculateStaffCommission('TRAIN', 72500).commissionPaisa, 2000); // Fixed ৳20
console.log('✓ Test 6 Passed: Staff sales commission formulas by travel vertical verified');

// ============================================================================
// 7. MULTI-COUNTER CONCURRENCY & SHIFT CONSTRAINTS
// ============================================================================

function canOpenShift(currentStaffOpenShift, counterOpenShift) {
  if (currentStaffOpenShift) {
    return { allowed: false, error: 'STAFF_ALREADY_HAS_OPEN_SHIFT' };
  }
  if (counterOpenShift) {
    return { allowed: false, error: 'COUNTER_ALREADY_OCCUPIED' };
  }
  return { allowed: true };
}

// Test 7.1: One open shift per staff
assert.strictEqual(canOpenShift({ id: 's1' }, null).allowed, false);
// Test 7.2: One open shift per counter terminal
assert.strictEqual(canOpenShift(null, { id: 's2' }).allowed, false);
// Test 7.3: Clean open shift
assert.strictEqual(canOpenShift(null, null).allowed, true);
console.log('✓ Test 7 Passed: Multi-counter terminal isolation & one-open-shift rule verified');

console.log('\nAll 7 counter system, cash math, refund, shift & security tests passed cleanly!\n');
