const assert = require('assert');
const crypto = require('crypto');

function md5(data) {
  return crypto.createHash('md5').update(data).digest('hex');
}

function verifyIpnHash(payload, storePassword) {
  if (!payload.verify_sign || !payload.verify_key) return false;
  const keys = payload.verify_key.split(',');
  const hashParts = [];
  for (const key of keys) {
    if (payload[key]) {
      hashParts.push(`${key}=${payload[key]}`);
    }
  }
  hashParts.push(`store_passwd=${md5(storePassword)}`);
  const generatedSign = md5(hashParts.join('&'));
  return generatedSign.toLowerCase() === payload.verify_sign.toLowerCase();
}

console.log('--- RUNNING SIGNATURE VERIFICATION TESTS ---');

const storePassword = 'horizon_test_pass';
const basePayload = {
  tran_id: 'SSL-1731238910-101',
  val_id: 'VAL-928374829',
  amount: '4500.00',
  currency: 'BDT',
  bank_tran_id: 'BANK-827364',
  verify_key: 'amount,bank_tran_id,currency,tran_id,val_id',
};

// Generate valid signature
const hashString = `amount=${basePayload.amount}&bank_tran_id=${basePayload.bank_tran_id}&currency=${basePayload.currency}&tran_id=${basePayload.tran_id}&val_id=${basePayload.val_id}&store_passwd=${md5(storePassword)}`;
const validSign = md5(hashString);

// Test 1: Valid signature passes
const validPayload = { ...basePayload, verify_sign: validSign };
assert.strictEqual(verifyIpnHash(validPayload, storePassword), true, 'Valid IPN signature must verify');
console.log('✓ Test 1 Passed: Valid SSLCommerz IPN hash signature verified');

// Test 2: Tampered amount rejected
const tamperedPayload = { ...basePayload, amount: '500.00', verify_sign: validSign };
assert.strictEqual(verifyIpnHash(tamperedPayload, storePassword), false, 'Tampered amount must be rejected');
console.log('✓ Test 2 Passed: Tampered IPN amount rejected by hash verification');

// Test 3: Wrong store password rejected
assert.strictEqual(verifyIpnHash(validPayload, 'wrong_pass'), false, 'Wrong store password must fail');
console.log('✓ Test 3 Passed: Signature with invalid password rejected');

console.log('All signature verification tests passed successfully!\n');
