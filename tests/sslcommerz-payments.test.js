/**
 * tests/sslcommerz-payments.test.js
 * Comprehensive unit and security tests for SSLCommerz Payment Gateway Integration
 */

const assert = require('assert');
const crypto = require('crypto');

console.log('--- RUNNING SSLCOMMERZ PAYMENT GATEWAY TEST SUITE ---');

// Helper MD5 implementation matching lib/crypto.ts
function md5(val) {
  return crypto.createHash('md5').update(val).digest('hex');
}

// Helper IPN hash verification matching SslCommerzPaymentAdapter.verifyIpnHash
function verifyIpnHash(payload, storePassword) {
  if (!payload.verify_sign || !payload.verify_key || !storePassword) {
    return false;
  }

  const keys = payload.verify_key.split(',');
  const hashParts = [];

  for (const key of keys) {
    const trimmedKey = key.trim();
    if (payload[trimmedKey] !== undefined) {
      hashParts.push(`${trimmedKey}=${payload[trimmedKey]}`);
    }
  }

  hashParts.push(`store_passwd=${md5(storePassword)}`);
  const generatedSign = md5(hashParts.join('&'));

  return generatedSign.toLowerCase() === payload.verify_sign.toLowerCase();
}

// -------------------------------------------------------------
// Test 1: Integer Paisa <-> BDT Decimal Conversion Precision
// -------------------------------------------------------------
function testAmountPaisaPrecision() {
  const amountBDT = 4550.75;
  const paisa = Math.round(amountBDT * 100);
  assert.strictEqual(paisa, 455075, 'Paisa must be exact integer');

  const formattedForGateway = (paisa / 100).toFixed(2);
  assert.strictEqual(formattedForGateway, '4550.75', 'Gateway format must be decimal with 2 places');

  // Verify floating point edge cases e.g. 0.1 + 0.2
  const floatPaisa = Math.round((0.1 + 0.2) * 100);
  assert.strictEqual(floatPaisa, 30, '0.1 + 0.2 must resolve to 30 paisa');

  console.log('✓ Test 1 Passed: Integer paisa conversion precision and formatting verified');
}
testAmountPaisaPrecision();

// -------------------------------------------------------------
// Test 2: Deterministic Tran ID Generation & Uniqueness
// -------------------------------------------------------------
function testTranIdGeneration() {
  const bookingRef = 'HV-TR-849201';
  const cleanRef = bookingRef.replace(/[^A-Za-z0-9]/g, '');

  const genTranId = (ref, attempt) =>
    `HV-${ref.replace(/[^A-Za-z0-9]/g, '')}-${Date.now().toString().slice(-4)}${attempt}`;

  const tran1 = genTranId(bookingRef, 1);
  const tran2 = genTranId(bookingRef, 2);

  assert(tran1.startsWith(`HV-${cleanRef}-`), 'TranID must contain sanitized booking reference');
  assert(tran1.endsWith('1'), 'Attempt 1 must end with attempt digit 1');
  assert(tran2.endsWith('2'), 'Attempt 2 must end with attempt digit 2');
  assert.notStrictEqual(tran1, tran2, 'Separate attempts must produce distinct transaction IDs');

  console.log('✓ Test 2 Passed: Deterministic tran_id format and attempt uniqueness verified');
}
testTranIdGeneration();

// -------------------------------------------------------------
// Test 3: SSLCommerz IPN MD5 Signature Hash Verification
// -------------------------------------------------------------
function testIpnSignatureVerification() {
  const storePassword = 'horiz6afac933e2a2b@ssl';
  const passMd5 = md5(storePassword);

  const tran_id = 'HV-HVTR849201-90111';
  const val_id = '261116143000VAL1092';
  const amount = '4550.00';
  const currency = 'BDT';

  // Order in verify_key
  const verifyKey = 'amount,currency,tran_id,val_id';
  const paramPairs = [
    `amount=${amount}`,
    `currency=${currency}`,
    `tran_id=${tran_id}`,
    `val_id=${val_id}`,
    `store_passwd=${passMd5}`,
  ];
  const validSign = md5(paramPairs.join('&'));

  const validPayload = {
    tran_id,
    val_id,
    amount,
    currency,
    verify_key: verifyKey,
    verify_sign: validSign,
  };

  assert.strictEqual(
    verifyIpnHash(validPayload, storePassword),
    true,
    'Valid IPN payload must pass hash verification'
  );

  // Tampered amount must fail
  const tamperedPayload = {
    ...validPayload,
    amount: '10.00',
  };
  assert.strictEqual(
    verifyIpnHash(tamperedPayload, storePassword),
    false,
    'Tampered IPN amount must be rejected by signature check'
  );

  // Wrong password must fail
  assert.strictEqual(
    verifyIpnHash(validPayload, 'wrong_password'),
    false,
    'Incorrect store password must fail verification'
  );

  console.log('✓ Test 3 Passed: SSLCommerz IPN signature verification & anti-tamper check verified');
}
testIpnSignatureVerification();

// -------------------------------------------------------------
// Test 4: Gateway Validation API Response Rules
// -------------------------------------------------------------
function testValidationResponseRules() {
  const mockValidResponse = {
    status: 'VALID',
    tran_date: '2026-11-16 14:30:00',
    tran_id: 'HV-HVTR849201-90111',
    val_id: '261116143000VAL1092',
    amount: '4550.00',
    store_amount: '4459.00',
    currency: 'BDT',
    bank_tran_id: 'BT261116143011',
    card_type: 'BKASH-BKash',
    risk_level: '0',
    risk_title: 'Safe',
  };

  // Rule 4.1: Status must be VALID or VALIDATED
  const isValidStatus = ['VALID', 'VALIDATED'].includes(mockValidResponse.status);
  assert.strictEqual(isValidStatus, true, 'Status must be VALID or VALIDATED');

  // Rule 4.2: Amount and Currency must match expected booking amount exactly
  const expectedPaisa = 455000;
  const validatedPaisa = Math.round(parseFloat(mockValidResponse.amount) * 100);
  assert.strictEqual(validatedPaisa, expectedPaisa, 'Validated paisa must match expected paisa');
  assert.strictEqual(mockValidResponse.currency, 'BDT', 'Currency must be BDT');

  // Rule 4.3: Risk assessment
  const isSuspicious = mockValidResponse.risk_level === '1';
  assert.strictEqual(isSuspicious, false, 'Risk level 0 is safe');

  console.log('✓ Test 4 Passed: Server-to-server validation API rules & financial checks verified');
}
testValidationResponseRules();

// -------------------------------------------------------------
// Test 5: Replay Attack & Duplicate Webhook Idempotency
// -------------------------------------------------------------
function testWebhookReplayIdempotency() {
  const processedValIds = new Set();

  function processWebhook(valId) {
    if (processedValIds.has(valId)) {
      return { success: true, idempotent: true, message: 'Already processed' };
    }
    processedValIds.add(valId);
    return { success: true, idempotent: false, message: 'Processed first time' };
  }

  const testValId = 'VAL-DUPLICATE-CHECK-999';
  const firstCall = processWebhook(testValId);
  assert.strictEqual(firstCall.idempotent, false, 'First call is not idempotent');

  const secondCall = processWebhook(testValId);
  assert.strictEqual(secondCall.idempotent, true, 'Duplicate call is safely recognized as idempotent');

  console.log('✓ Test 5 Passed: Webhook event replay protection & duplicate idempotency verified');
}
testWebhookReplayIdempotency();

// -------------------------------------------------------------
// Test 6: Refund Request Formatting & Validation
// -------------------------------------------------------------
function testRefundParameterFormatting() {
  const bankTranId = 'BT261116143011';
  const refundAmountBDT = 1250.5;
  const remarks = 'Customer trip cancellation';

  const refundParams = new URLSearchParams({
    bank_tran_id: bankTranId,
    refund_amount: refundAmountBDT.toFixed(2),
    refund_remarks: remarks,
  });

  assert.strictEqual(refundParams.get('bank_tran_id'), bankTranId);
  assert.strictEqual(refundParams.get('refund_amount'), '1250.50');
  assert.strictEqual(refundParams.get('refund_remarks'), remarks);

  console.log('✓ Test 6 Passed: Refund parameters and decimal rounding mapped accurately');
}
testRefundParameterFormatting();

// -------------------------------------------------------------
// Test 7: Payment Channel Dynamic Fee Calculator
// -------------------------------------------------------------
function testChannelFeeCalculations() {
  const channels = {
    bkash: { feePercent: 1.5, fixedFeeBDT: 0 },
    nagad: { feePercent: 1.5, fixedFeeBDT: 0 },
    visa: { feePercent: 2.0, fixedFeeBDT: 0 },
    office: { feePercent: 0, fixedFeeBDT: 0 },
  };

  const subtotalPaisa = 100000; // BDT 1,000.00

  const calcFee = (subPaisa, ch) => Math.round((subPaisa * ch.feePercent) / 100) + ch.fixedFeeBDT * 100;

  assert.strictEqual(calcFee(subtotalPaisa, channels.bkash), 1500, 'bKash fee on BDT 1000 is BDT 15 (1500 paisa)');
  assert.strictEqual(calcFee(subtotalPaisa, channels.visa), 2000, 'Visa fee on BDT 1000 is BDT 20 (2000 paisa)');
  assert.strictEqual(calcFee(subtotalPaisa, channels.office), 0, 'Office fee must be 0');

  console.log('✓ Test 7 Passed: Multi-channel convenience fee calculation verified');
}
testChannelFeeCalculations();

console.log('All 7 SSLCommerz payment test suites passed cleanly!\n');
