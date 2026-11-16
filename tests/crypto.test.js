const assert = require('assert');
const crypto = require('crypto');

// Inline AES-256-GCM logic for standalone test
const ALGORITHM = 'aes-256-gcm';
const KEY = crypto.randomBytes(32);

function testEncrypt(text) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let enc = cipher.update(text, 'utf8', 'hex');
  enc += cipher.final('hex');
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc}`;
}

function testDecrypt(cipherText) {
  const [ivHex, tagHex, encHex] = cipherText.split(':');
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  let dec = decipher.update(encHex, 'hex', 'utf8');
  dec += decipher.final('utf8');
  return dec;
}

function maskSensitive(str) {
  if (!str || str.length <= 4) return '****';
  return `${str.slice(0, 2)}****${str.slice(-2)}`;
}

console.log('--- RUNNING CRYPTOGRAPHY & DATA PROTECTION TESTS ---');

// Test 1: AES-256-GCM Round-trip
const secretPassport = 'A18294726';
const encrypted = testEncrypt(secretPassport);
assert.notStrictEqual(encrypted, secretPassport, 'Ciphertext must not be plaintext');
const decrypted = testDecrypt(encrypted);
assert.strictEqual(decrypted, secretPassport, 'Decrypted text must match original plaintext');
console.log('✓ Test 1 Passed: AES-256-GCM encryption/decryption round-trip verified');

// Test 2: Masking Sensitive Data
const masked = maskSensitive('A18294726');
assert.strictEqual(masked, 'A1****26', 'Sensitive string masked correctly');
console.log(`✓ Test 2 Passed: Passport masked correctly: ${masked}`);

console.log('All cryptography tests passed successfully!\n');
