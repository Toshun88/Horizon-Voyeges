/**
 * Horizon Voyages - Authentication, Account, Cryptography & Security Test Suite
 * Validates scrypt KDF, anti-enumeration, phone normalization, open redirect defense,
 * OTP Rule 4, RFC 6238 TOTP, sliding-window rate limiting, AES-256-GCM key rotation,
 * edge badges, RBAC, and IDOR protection.
 */

const assert = require('assert');
const crypto = require('crypto');

console.log('--- RUNNING AUTHENTICATION, ACCOUNT & SECURITY TEST SUITE ---');

// ============================================================================
// 1. MEMORY-HARD SCRYPT PASSWORD HASHING & TIMING-SAFE VERIFICATION
// ============================================================================

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

function hashPassword(password) {
  if (!password || password.length < 8) {
    throw new Error('Password must be at least 8 characters long');
  }
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `$scrypt$N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith('$scrypt$')) {
    // Constant-time anti-enumeration dummy scrypt derivation
    const dummySalt = Buffer.alloc(16, 1);
    crypto.scryptSync(password || 'dummy', dummySalt, KEY_LEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });
    return false;
  }

  try {
    const parts = storedHash.split('$');
    if (parts.length !== 5) return false;
    const salt = Buffer.from(parts[3], 'hex');
    const expectedHash = Buffer.from(parts[4], 'hex');

    const actualHash = crypto.scryptSync(password, salt, KEY_LEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });

    return crypto.timingSafeEqual(expectedHash, actualHash);
  } catch {
    return false;
  }
}

// Test 1.1: Valid password hashing format
const rawPass = 'SecretP@ssw0rd2026!';
const hashed = hashPassword(rawPass);
assert.ok(hashed.startsWith('$scrypt$N=16384,r=8,p=1$'), 'Hash must adhere to scrypt format');
assert.strictEqual(hashed.split('$').length, 5, 'Hash must contain 5 dollar-separated segments');
console.log('✓ Test 1.1 Passed: Scrypt memory-hard password hashing format verified');

// Test 1.2: Password verification success and failure
assert.strictEqual(verifyPassword(rawPass, hashed), true, 'Correct password must verify successfully');
assert.strictEqual(verifyPassword('WrongP@ssword123', hashed), false, 'Wrong password must be rejected');
console.log('✓ Test 1.2 Passed: Scrypt password verification succeeds for valid and rejects invalid');

// Test 1.3: Rejection of short passwords
assert.throws(() => hashPassword('short'), /at least 8 characters/, 'Password < 8 chars must be rejected');
console.log('✓ Test 1.3 Passed: Sub-8-character password rejected before hashing');

// Test 1.4: Constant-time dummy work on missing or null user hash (Anti-Enumeration)
const dummyStart = Date.now();
const missingResult = verifyPassword(rawPass, null);
const dummyDuration = Date.now() - dummyStart;
assert.strictEqual(missingResult, false, 'Missing user hash must return false');
assert.ok(dummyDuration >= 2, 'Dummy verification must perform real scrypt work to thwart timing attacks');
console.log(`✓ Test 1.4 Passed: Constant-time dummy scrypt verification executed in ${dummyDuration}ms`);

// ============================================================================
// 2. PASSWORD STRENGTH & WEAK PASSWORD BLACKLIST
// ============================================================================

const COMMON_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password123',
  'bangladesh',
  'bangladesh123',
  'dhaka123',
  'horizon123',
]);

function evaluatePasswordStrength(password) {
  if (!password || password.length < 8) {
    return { score: 0, label: 'Too short', isCommon: false, valid: false };
  }
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) {
    return { score: 1, label: 'Very Weak (Common Password)', isCommon: true, valid: false };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  const valid = score >= 3 && password.length >= 8;
  return { score, valid, isCommon: false };
}

// Test 2.1: Common passwords rejected
const commonCheck = evaluatePasswordStrength('bangladesh123');
assert.strictEqual(commonCheck.isCommon, true, 'Common password must be flagged');
assert.strictEqual(commonCheck.valid, false, 'Common password must not be accepted');

// Test 2.2: Strong password accepted
const strongCheck = evaluatePasswordStrength('Horizon#Sec2026_Tr@vel');
assert.ok(strongCheck.score >= 4, 'High entropy password must score high');
assert.strictEqual(strongCheck.valid, true, 'High entropy password must be accepted');
console.log('✓ Test 2 Passed: Password strength and common password blacklist verified');

// ============================================================================
// 3. BANGLADESHI & INTERNATIONAL PHONE NORMALIZATION (E.164)
// ============================================================================

const BD_MOBILE_REGEX = /^\+8801[3-9]\d{8}$/;

function normalizePhone(rawPhone, defaultCountryCode = '+880') {
  if (!rawPhone || typeof rawPhone !== 'string') {
    return { valid: false, e164: '', error: 'Phone number is required' };
  }
  let cleaned = rawPhone.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('00')) cleaned = '+' + cleaned.slice(2);

  if (!cleaned.startsWith('+')) {
    if (defaultCountryCode === '+880' || cleaned.startsWith('880') || cleaned.startsWith('01') || /^1[3-9]\d{8}$/.test(cleaned)) {
      if (cleaned.startsWith('880')) cleaned = '+' + cleaned;
      else if (cleaned.startsWith('01')) cleaned = '+88' + cleaned;
      else if (/^1[3-9]\d{8}$/.test(cleaned)) cleaned = '+880' + cleaned;
      else cleaned = defaultCountryCode + cleaned.replace(/^0+/, '');
    } else {
      cleaned = defaultCountryCode + cleaned.replace(/^0+/, '');
    }
  }

  if (cleaned.startsWith('+88001')) cleaned = '+8801' + cleaned.slice(6);

  if (cleaned.startsWith('+880')) {
    if (!BD_MOBILE_REGEX.test(cleaned)) {
      return { valid: false, e164: cleaned, error: 'Invalid BD mobile number' };
    }
    const prefix = cleaned.slice(4, 6);
    const opMap = { '13': 'GP', '17': 'GP', '14': 'BL', '19': 'BL', '15': 'Teletalk', '16': 'Airtel', '18': 'Robi' };
    return { valid: true, e164: cleaned, operator: opMap[prefix] || 'BD Operator' };
  }

  const intlRegex = /^\+[1-9]\d{7,14}$/;
  if (!intlRegex.test(cleaned)) {
    return { valid: false, e164: cleaned, error: 'Invalid international number' };
  }
  return { valid: true, e164: cleaned, operator: 'International' };
}

// Test 3.1: BD standard variations normalize identically to E.164
const p1 = normalizePhone('01712345678');
const p2 = normalizePhone('8801712345678');
const p3 = normalizePhone('+880 1712-345678');
const p4 = normalizePhone('1712345678');
const p5 = normalizePhone('+88001712345678'); // Accidental double 0

assert.strictEqual(p1.e164, '+8801712345678');
assert.strictEqual(p2.e164, '+8801712345678');
assert.strictEqual(p3.e164, '+8801712345678');
assert.strictEqual(p4.e164, '+8801712345678');
assert.strictEqual(p5.e164, '+8801712345678');
assert.strictEqual(p1.operator, 'GP');

// Test 3.2: Robi, Banglalink, Airtel, Teletalk
assert.strictEqual(normalizePhone('01812345678').operator, 'Robi');
assert.strictEqual(normalizePhone('01912345678').operator, 'BL');
assert.strictEqual(normalizePhone('01612345678').operator, 'Airtel');
assert.strictEqual(normalizePhone('01512345678').operator, 'Teletalk');

// Test 3.3: Invalid prefixes rejected
assert.strictEqual(normalizePhone('01212345678').valid, false); // 012 does not exist in BD
assert.strictEqual(normalizePhone('0171234').valid, false); // too short

// Test 3.4: International number
const intl = normalizePhone('+447911123456');
assert.strictEqual(intl.valid, true);
assert.strictEqual(intl.e164, '+447911123456');
console.log('✓ Test 3 Passed: Bangladeshi and International phone normalization verified');

// ============================================================================
// 4. SAFE REDIRECT VALIDATION (OPEN REDIRECT DEFENSE)
// ============================================================================

function validateSafeRedirect(rawRedirect, fallback = '/account') {
  if (!rawRedirect || typeof rawRedirect !== 'string') return fallback;
  const trimmed = rawRedirect.trim();

  // Must start with '/' and NOT '//' or '/\'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }

  // Block embedded schemes or control characters
  if (/[\r\n\t]/.test(trimmed) || /^[a-zA-Z]+:/.test(trimmed) || trimmed.includes('://')) {
    return fallback;
  }

  return trimmed;
}

// Test 4.1: Legitimate internal paths pass
assert.strictEqual(validateSafeRedirect('/account'), '/account');
assert.strictEqual(validateSafeRedirect('/checkout?bookingId=HV-12345'), '/checkout?bookingId=HV-12345');
assert.strictEqual(validateSafeRedirect('/admin/dashboard'), '/admin/dashboard');

// Test 4.2: Malicious open redirects sanitized to fallback
assert.strictEqual(validateSafeRedirect('https://evil.com'), '/account');
assert.strictEqual(validateSafeRedirect('//evil.com/phishing'), '/account');
assert.strictEqual(validateSafeRedirect('/\\evil.com'), '/account');
assert.strictEqual(validateSafeRedirect('javascript:alert(1)'), '/account');
assert.strictEqual(validateSafeRedirect('data:text/html,bad'), '/account');
assert.strictEqual(validateSafeRedirect('/account\r\nSet-Cookie:bad=1'), '/account');
console.log('✓ Test 4 Passed: Open redirect vulnerability defenses strictly enforced');

// ============================================================================
// 5. OTP GENERATION, CONTEXT-BOUND HASHING & RULE 4 ENFORCEMENT
// ============================================================================

const AUTH_SECRET = 'horizon_test_secret_32bytes_minimum_key_len!!';

function hashToken(token) {
  return crypto.createHmac('sha256', AUTH_SECRET).update(token).digest('hex');
}

function hashOtpForTarget(code, target, purpose) {
  return hashToken(`OTP:${target.toLowerCase()}:${purpose.toUpperCase()}:${code.trim()}`);
}

function isDevMockOtpAllowed(appEnv, nodeEnv) {
  if (nodeEnv === 'production' || appEnv === 'production' || appEnv === 'sandbox') {
    return false;
  }
  return appEnv === 'development';
}

// Test 5.1: Context-bound OTP hashing prevents cross-account and cross-purpose replay
const code = '742918';
const hashLoginTargetA = hashOtpForTarget(code, '+8801712345678', 'LOGIN');
const hashLoginTargetB = hashOtpForTarget(code, '+8801812345678', 'LOGIN');
const hashResetTargetA = hashOtpForTarget(code, '+8801712345678', 'RESET_PASSWORD');

assert.notStrictEqual(hashLoginTargetA, hashLoginTargetB, 'Same OTP for different targets must produce different hashes');
assert.notStrictEqual(hashLoginTargetA, hashResetTargetA, 'Same OTP for different purposes must produce different hashes');

// Test 5.2: NON-NEGOTIABLE RULE 4 - Mock OTP 123456 in production/sandbox
assert.strictEqual(isDevMockOtpAllowed('production', 'production'), false, 'Mock OTP blocked in production');
assert.strictEqual(isDevMockOtpAllowed('production', 'development'), false, 'Mock OTP blocked if APP_ENV=production');
assert.strictEqual(isDevMockOtpAllowed('development', 'production'), false, 'Mock OTP blocked if NODE_ENV=production');
assert.strictEqual(isDevMockOtpAllowed('sandbox', 'development'), false, 'Mock OTP blocked in sandbox');
assert.strictEqual(isDevMockOtpAllowed('development', 'development'), true, 'Mock OTP allowed ONLY in local dev');
console.log('✓ Test 5 Passed: Context-bound OTP hashing and Non-Negotiable Rule 4 verified');

// ============================================================================
// 6. RFC 6238 TOTP TWO-FACTOR AUTHENTICATION & RECOVERY CODES
// ============================================================================

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
  let bits = 0, value = 0, output = '';
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(encoded) {
  const cleaned = encoded.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0;
  const bytes = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function computeTotpCodeAtStep(secretBase32, stepCounter) {
  const key = base32Decode(secretBase32);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(stepCounter), 0);

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

function verifyTotpCode(secretBase32, inputCode, currentTimestampMs = Date.now()) {
  const step = Math.floor(currentTimestampMs / 1000 / 30);
  const codeTrimmed = (inputCode || '').trim();
  for (const offset of [0, -1, 1]) {
    const computed = computeTotpCodeAtStep(secretBase32, step + offset);
    if (crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(codeTrimmed))) {
      return true;
    }
  }
  return false;
}

// Test 6.1: TOTP Base32 encoding and decoding roundtrip
const rawSecretBuf = crypto.randomBytes(20);
const secretB32 = base32Encode(rawSecretBuf);
const decodedBuf = base32Decode(secretB32);
assert.strictEqual(rawSecretBuf.toString('hex'), decodedBuf.toString('hex'), 'Base32 round-trip must match bytes');

// Test 6.2: TOTP Code computation and window verification
const now = Date.now();
const currentStep = Math.floor(now / 1000 / 30);
const currentTotp = computeTotpCodeAtStep(secretB32, currentStep);
assert.strictEqual(currentTotp.length, 6, 'TOTP code must be exactly 6 digits');
assert.strictEqual(verifyTotpCode(secretB32, currentTotp, now), true, 'Current step TOTP must verify');

// Verification within 30s drift window
const driftMinus25s = now + 25000;
assert.strictEqual(verifyTotpCode(secretB32, currentTotp, driftMinus25s), true, 'Tolerates clock drift within +/- 1 step');

// Rejects invalid code
assert.strictEqual(verifyTotpCode(secretB32, '000000', now), false, 'Invalid TOTP must be rejected');

// Test 6.3: Recovery Code Hashing
function generateRecoveryCodes(count = 8) {
  const rawCodes = [];
  const hashedCodes = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(5).toString('hex').toUpperCase(); // 10 chars
    rawCodes.push(code);
    hashedCodes.push(hashToken(`RECOVERY:${code}`));
  }
  return { rawCodes, hashedCodes };
}

const { rawCodes, hashedCodes } = generateRecoveryCodes(8);
assert.strictEqual(rawCodes.length, 8);
assert.strictEqual(hashedCodes.length, 8);
assert.strictEqual(hashedCodes[0], hashToken(`RECOVERY:${rawCodes[0]}`));
console.log('✓ Test 6 Passed: RFC 6238 TOTP 2FA and single-use recovery code hashing verified');

// ============================================================================
// 7. AES-256-GCM KEY-VERSIONED ENCRYPTION, DECRYPTION & KEY ROTATION
// ============================================================================

const KEY_V1 = crypto.randomBytes(32);
const KEY_V2 = crypto.randomBytes(32);

function encryptGCM(text, key, version = 1) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let enc = cipher.update(text, 'utf8', 'hex');
  enc += cipher.final('hex');
  const tag = cipher.getAuthTag();
  return `v${version}:${iv.toString('hex')}:${tag.toString('hex')}:${enc}`;
}

function decryptGCM(cipherText, currentKey, previousKey = null) {
  const parts = cipherText.split(':');
  if (parts.length !== 4) return null;
  const [, ivHex, tagHex, encHex] = parts;

  function tryDecrypt(key) {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    let dec = decipher.update(encHex, 'hex', 'utf8');
    dec += decipher.final('utf8');
    return dec;
  }

  try {
    return tryDecrypt(currentKey);
  } catch (err) {
    if (previousKey) {
      return tryDecrypt(previousKey);
    }
    throw err;
  }
}

function maskIdNumber(idNumber) {
  if (!idNumber || idNumber.length <= 4) return '****';
  const visible = idNumber.slice(-4);
  return '*'.repeat(idNumber.length - 4) + visible;
}

// Test 7.1: GCM encryption format and roundtrip
const travelerNid = '19942692512345678';
const cipherV1 = encryptGCM(travelerNid, KEY_V1, 1);
assert.ok(cipherV1.startsWith('v1:'), 'Ciphertext must start with key version v1');
const decryptedV1 = decryptGCM(cipherV1, KEY_V1);
assert.strictEqual(decryptedV1, travelerNid, 'Decrypted text must match original NID');

// Test 7.2: Key Rotation with Fallback
// System rotates to KEY_V2 as current, KEY_V1 as previous
const decryptedWithFallback = decryptGCM(cipherV1, KEY_V2, KEY_V1);
assert.strictEqual(decryptedWithFallback, travelerNid, 'Old ciphertext decrypts via previous key fallback');

// Re-encrypt to V2
const cipherV2 = encryptGCM(decryptedWithFallback, KEY_V2, 2);
assert.ok(cipherV2.startsWith('v2:'), 'Re-encrypted ciphertext now uses v2');
assert.strictEqual(decryptGCM(cipherV2, KEY_V2), travelerNid, 'New ciphertext decrypts with key v2');

// Test 7.3: ID Number Masking
const maskedNid = maskIdNumber(travelerNid);
assert.strictEqual(maskedNid, '*************5678', 'Only last 4 digits remain unmasked');
console.log('✓ Test 7 Passed: AES-256-GCM key-versioned encryption, key rotation and ID masking verified');

// ============================================================================
// 8. HMAC-SIGNED EDGE BADGES (ZERO-DB EDGE MIDDLEWARE AUTH)
// ============================================================================

function signEdgeBadge(payload, secret = AUTH_SECRET) {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyEdgeBadge(token, secret = AUTH_SECRET) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  if (sig !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (Date.now() > payload.exp) return null; // Expired
    return payload;
  } catch {
    return null;
  }
}

// Test 8.1: Valid edge badge verification
const validPayload = {
  uid: 'usr_admin123',
  role: 'ADMIN',
  tfa: true,
  exp: Date.now() + 3600 * 1000,
};
const edgeToken = signEdgeBadge(validPayload);
const verifiedBadge = verifyEdgeBadge(edgeToken);
assert.strictEqual(verifiedBadge.uid, 'usr_admin123');
assert.strictEqual(verifiedBadge.role, 'ADMIN');
assert.strictEqual(verifiedBadge.tfa, true);

// Test 8.2: Tampered payload rejected
const [validData, validSig] = edgeToken.split('.');
// Modify characters in payload data so payload does not match HMAC signature
const tamperedData = validData.slice(0, -3) + 'XYZ';
const tamperedToken = `${tamperedData}.${validSig}`;
assert.strictEqual(verifyEdgeBadge(tamperedToken), null, 'Tampered badge must be rejected by HMAC verification');

// Test 8.3: Expired token rejected
const expiredPayload = { uid: 'usr_1', role: 'CUSTOMER', tfa: false, exp: Date.now() - 1000 };
const expiredToken = signEdgeBadge(expiredPayload);
assert.strictEqual(verifyEdgeBadge(expiredToken), null, 'Expired badge must return null');
console.log('✓ Test 8 Passed: HMAC-signed edge badge validation and tamper detection verified');

// ============================================================================
// 9. SLIDING-WINDOW RATE LIMITING & CAPTCHA THRESHOLDS
// ============================================================================

class MemoryRateLimiter {
  constructor() {
    this.hits = new Map();
  }

  check(key, limit, windowMs, captchaThreshold) {
    const now = Date.now();
    const windowStart = now - windowMs;
    let timestamps = this.hits.get(key) || [];
    timestamps = timestamps.filter(t => t > windowStart);
    timestamps.push(now);
    this.hits.set(key, timestamps);

    const count = timestamps.length;
    const allowed = count <= limit;
    const requiresCaptcha = Boolean(captchaThreshold && count >= captchaThreshold);
    const retryAfter = allowed ? 0 : Math.ceil((timestamps[0] + windowMs - now) / 1000);

    return { allowed, requiresCaptcha, count, retryAfter };
  }
}

const limiter = new MemoryRateLimiter();
const clientIp = '103.205.71.12';

// 5 attempts limit, captcha threshold at 3
for (let i = 1; i <= 2; i++) {
  const res = limiter.check(clientIp, 5, 60000, 3);
  assert.strictEqual(res.allowed, true);
  assert.strictEqual(res.requiresCaptcha, false);
}

// 3rd attempt: CAPTCHA required
const res3 = limiter.check(clientIp, 5, 60000, 3);
assert.strictEqual(res3.allowed, true);
assert.strictEqual(res3.requiresCaptcha, true);

// 4th and 5th attempt: Allowed with CAPTCHA
assert.strictEqual(limiter.check(clientIp, 5, 60000, 3).allowed, true);
assert.strictEqual(limiter.check(clientIp, 5, 60000, 3).allowed, true);

// 6th attempt: Hard rate limit exceeded
const blockedRes = limiter.check(clientIp, 5, 60000, 3);
assert.strictEqual(blockedRes.allowed, false, 'Requests beyond limit must be blocked');
assert.ok(blockedRes.retryAfter > 0, 'Retry-after seconds must be reported');
console.log('✓ Test 9 Passed: Sliding-window rate limiter with progressive CAPTCHA challenge verified');

// ============================================================================
// 10. RBAC PRIVILEGE ESCALATION & IDOR DEFENSE
// ============================================================================

function authorizeRoleAccess(userRole, requiredRole) {
  const roleHierarchy = {
    CUSTOMER: 1,
    AGENT: 2,
    STAFF: 3,
    ADMIN: 4,
  };
  return (roleHierarchy[userRole] || 0) >= (roleHierarchy[requiredRole] || 99);
}

// Test 10.1: Role Hierarchy
assert.strictEqual(authorizeRoleAccess('CUSTOMER', 'ADMIN'), false, 'CUSTOMER cannot access ADMIN');
assert.strictEqual(authorizeRoleAccess('STAFF', 'ADMIN'), false, 'STAFF cannot access ADMIN');
assert.strictEqual(authorizeRoleAccess('ADMIN', 'STAFF'), true, 'ADMIN has access to STAFF area');
assert.strictEqual(authorizeRoleAccess('ADMIN', 'CUSTOMER'), true, 'ADMIN has access to customer resources');

// Test 10.2: IDOR Traveler Access Defense
function verifyTravelerOwnership(travelerOwnerId, requestUserId, requestUserRole) {
  if (requestUserRole === 'ADMIN') return true;
  return travelerOwnerId === requestUserId;
}

assert.strictEqual(verifyTravelerOwnership('user_A', 'user_A', 'CUSTOMER'), true, 'Owner can access their own traveler');
assert.strictEqual(verifyTravelerOwnership('user_A', 'user_B', 'CUSTOMER'), false, 'IDOR blocked: User B cannot access User A traveler');
assert.strictEqual(verifyTravelerOwnership('user_A', 'admin_1', 'ADMIN'), true, 'Admin can view traveler records');
console.log('✓ Test 10 Passed: RBAC privilege boundaries and IDOR defense verified');

// ============================================================================
// 11. GUEST CHECKOUT & ACCOUNT LINKING (NO-FORCED-AUTH HONESTY)
// ============================================================================

function canProceedWithBooking(userSession) {
  // Booking engine permits guest checkout when userSession is null
  return {
    allowed: true,
    isGuest: !userSession,
    userId: userSession ? userSession.userId : null,
  };
}

const guestCheckout = canProceedWithBooking(null);
assert.strictEqual(guestCheckout.allowed, true, 'Guest checkout must be permitted without login');
assert.strictEqual(guestCheckout.isGuest, true);
assert.strictEqual(guestCheckout.userId, null);

const authenticatedCheckout = canProceedWithBooking({ userId: 'usr_verified99' });
assert.strictEqual(authenticatedCheckout.allowed, true);
assert.strictEqual(authenticatedCheckout.isGuest, false);
assert.strictEqual(authenticatedCheckout.userId, 'usr_verified99');
console.log('✓ Test 11 Passed: Optional authentication and guest checkout preservation verified');

console.log('\nAll 11 authentication, account, cryptography & security tests passed cleanly!\n');
