const assert = require('assert');

const VALID_TRANSITIONS = {
  INITIATED: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'],
  PENDING: ['PAID', 'FAILED', 'CANCELLED'],
  PAID: ['REFUNDED', 'PARTIALLY_REFUNDED'],
  FAILED: [],
  CANCELLED: [],
  REFUNDED: [],
  PARTIALLY_REFUNDED: ['REFUNDED'],
};

function simulateTransition(payment, targetStatus, newAmount) {
  if (payment.status === targetStatus) {
    return { success: true, isIdempotent: true, payment };
  }

  const allowed = VALID_TRANSITIONS[payment.status] || [];
  if (!allowed.includes(targetStatus)) {
    return { success: false, error: `Invalid transition from ${payment.status} to ${targetStatus}` };
  }

  if (targetStatus === 'PAID') {
    if (newAmount !== undefined && newAmount !== payment.bookingAmount) {
      return { success: false, error: 'Amount mismatch detected' };
    }
  }

  return {
    success: true,
    payment: { ...payment, status: targetStatus },
  };
}

console.log('--- RUNNING PAYMENT STATE MACHINE TESTS ---');

const samplePayment = {
  id: 'PAY-1',
  status: 'INITIATED',
  amount: 5000,
  bookingAmount: 5000,
};

// Test 1: Valid transition INITIATED -> PENDING
const res1 = simulateTransition(samplePayment, 'PENDING');
assert.strictEqual(res1.success, true);
assert.strictEqual(res1.payment.status, 'PENDING');
console.log('✓ Test 1 Passed: Transition INITIATED -> PENDING allowed');

// Test 2: Valid transition PENDING -> PAID
const res2 = simulateTransition(res1.payment, 'PAID', 5000);
assert.strictEqual(res2.success, true);
assert.strictEqual(res2.payment.status, 'PAID');
console.log('✓ Test 2 Passed: Transition PENDING -> PAID verified with matching amount');

// Test 3: Idempotent duplicate callback
const res3 = simulateTransition(res2.payment, 'PAID', 5000);
assert.strictEqual(res3.success, true);
assert.strictEqual(res3.isIdempotent, true);
console.log('✓ Test 3 Passed: Idempotent duplicate callback safely returns existing PAID state');

// Test 4: Illegal transition PAID -> FAILED
const res4 = simulateTransition(res2.payment, 'FAILED');
assert.strictEqual(res4.success, false);
console.log('✓ Test 4 Passed: Illegal transition PAID -> FAILED successfully blocked');

// Test 5: Amount Tampering Detected
const res5 = simulateTransition(res1.payment, 'PAID', 2500); // Attempting to pay half
assert.strictEqual(res5.success, false);
assert.strictEqual(res5.error, 'Amount mismatch detected');
console.log('✓ Test 5 Passed: Tampered amount rejected by state machine before marking PAID');

console.log('All payment state machine tests passed successfully!\n');
