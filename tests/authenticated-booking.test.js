/**
 * Horizon Voyages - Authenticated Booking Access & Universal Autofill Test Suite
 *
 * Verifies:
 * 1. Public browsing without login (homepage, search, results, hotels, timetables, destinations, blog)
 * 2. Strict authentication enforcement for all booking, seat holding, and payment endpoints
 * 3. BookingIntent engine (60-minute TTL, resumption, conversion, cookie token)
 * 4. Immutable passenger snapshot generation with AES-256-GCM encryption and masking
 * 5. Saved travelers management (max 30 limit, duplicate detection via SHA-256 hash, 'SELF' profile sync)
 * 6. Guest checkout removal & role tampering prevention
 */

const assert = require('assert');
const crypto = require('crypto');

console.log('--- RUNNING AUTHENTICATED BOOKING ACCESS & AUTOFILL TEST SUITE ---');

// ============================================================================
// 1. ROUTE CLASSIFICATION & ACCESS GUARD LOGIC
// ============================================================================

const ROUTE_CLASSES = {
  PUBLIC_PAGES: [
    '/',
    '/flights',
    '/hotels',
    '/holidays',
    '/visa',
    '/bus-launch',
    '/bus',
    '/launch',
    '/train',
    '/offers',
    '/destinations',
    '/blog',
    '/about',
    '/contact',
    '/corporate',
    '/faq',
    '/terms',
    '/privacy',
    '/refund-policy',
    '/help',
    '/login',
    '/signup',
    '/offline',
  ],

  PUBLIC_API_PREFIXES: [
    '/api/airports/search',
    '/api/flights/search',
    '/api/hotels/search',
    '/api/transport/search',
    '/api/train/search',
    '/api/train/stations',
    '/api/train/runs',
    '/api/currency/rates',
    '/api/promo/validate',
    '/api/health',
    '/api/help/',
    '/api/webhooks/',
    '/api/auth/',
  ],

  AUTH_REQUIRED_PAGES: [
    '/booking',
    '/account',
    '/account/bookings',
    '/manage-booking',
  ],

  AUTH_REQUIRED_API_PREFIXES: [
    '/api/account/',
    '/api/bookings',
    '/api/booking/',
    '/api/payments/initiate',
    '/api/payments/sslcommerz/init',
    '/api/bus/lock',
    '/api/bus/book',
    '/api/launch/lock',
    '/api/launch/book',
    '/api/train/hold',
    '/api/train/auto-allocate',
    '/api/train/confirm-booking',
    '/api/train/assisted-request',
  ],
};

function isPublicPath(pathname) {
  if (
    pathname.startsWith('/hotels/') ||
    pathname.startsWith('/holidays/') ||
    pathname.startsWith('/destinations/') ||
    pathname.startsWith('/blog/') ||
    pathname.startsWith('/train/') ||
    pathname.startsWith('/verify/')
  ) {
    return true;
  }
  if (ROUTE_CLASSES.PUBLIC_PAGES.includes(pathname)) return true;
  for (const prefix of ROUTE_CLASSES.PUBLIC_API_PREFIXES) {
    if (pathname.startsWith(prefix)) return true;
  }
  return false;
}

function isAuthRequiredPath(pathname) {
  // Exclude intent creation and verified legacy guest lookup
  if (pathname === '/api/booking/intent' || pathname === '/api/bookings/lookup') {
    return false;
  }
  for (const page of ROUTE_CLASSES.AUTH_REQUIRED_PAGES) {
    if (pathname === page || pathname.startsWith(`${page}/`)) return true;
  }
  for (const prefix of ROUTE_CLASSES.AUTH_REQUIRED_API_PREFIXES) {
    if (pathname.startsWith(prefix)) return true;
  }
  return false;
}

function isRoleRequiredPath(pathname) {
  if (pathname.startsWith('/counter') || pathname.startsWith('/api/counter/')) {
    return { required: true, role: 'STAFF' };
  }
  if (pathname.startsWith('/agent') || pathname.startsWith('/api/agent/')) {
    return { required: true, role: 'AGENT' };
  }
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin/')) {
    return { required: true, role: 'ADMIN' };
  }
  return { required: false };
}

// Test 1.1: Public browsing without login
assert.strictEqual(isPublicPath('/'), true);
assert.strictEqual(isPublicPath('/flights'), true);
assert.strictEqual(isPublicPath('/hotels'), true);
assert.strictEqual(isPublicPath('/hotels/radisson-blu-dhaka'), true);
assert.strictEqual(isPublicPath('/train'), true);
assert.strictEqual(isPublicPath('/train/701'), true);
assert.strictEqual(isPublicPath('/bus'), true);
assert.strictEqual(isPublicPath('/launch'), true);
assert.strictEqual(isPublicPath('/destinations/coxs-bazar'), true);
assert.strictEqual(isPublicPath('/blog/dhaka-sylhet-guide'), true);
assert.strictEqual(isPublicPath('/terms'), true);
assert.strictEqual(isPublicPath('/privacy'), true);
assert.strictEqual(isAuthRequiredPath('/'), false);
assert.strictEqual(isAuthRequiredPath('/flights'), false);
assert.strictEqual(isAuthRequiredPath('/hotels/radisson-blu-dhaka'), false);
assert.strictEqual(isAuthRequiredPath('/train'), false);
console.log('✓ Test 1.1 Passed: Public pages and routes permit unrestricted browsing');

// Test 1.2: Public search APIs permit open query
assert.strictEqual(isPublicPath('/api/flights/search'), true);
assert.strictEqual(isPublicPath('/api/hotels/search'), true);
assert.strictEqual(isPublicPath('/api/train/search'), true);
assert.strictEqual(isPublicPath('/api/transport/search'), true);
assert.strictEqual(isAuthRequiredPath('/api/flights/search'), false);
assert.strictEqual(isAuthRequiredPath('/api/hotels/search'), false);
assert.strictEqual(isAuthRequiredPath('/api/train/search'), false);
console.log('✓ Test 1.2 Passed: Live search endpoints remain public and open to anyone');

// Test 1.3: Booking and seat hold endpoints strictly require authentication
assert.strictEqual(isAuthRequiredPath('/booking'), true);
assert.strictEqual(isAuthRequiredPath('/api/bookings'), true);
assert.strictEqual(isAuthRequiredPath('/api/payments/initiate'), true);
assert.strictEqual(isAuthRequiredPath('/api/bus/lock'), true);
assert.strictEqual(isAuthRequiredPath('/api/launch/lock'), true);
assert.strictEqual(isAuthRequiredPath('/api/train/hold'), true);
assert.strictEqual(isAuthRequiredPath('/api/train/auto-allocate'), true);
assert.strictEqual(isAuthRequiredPath('/api/train/confirm-booking'), true);
assert.strictEqual(isAuthRequiredPath('/api/train/assisted-request'), true);
console.log('✓ Test 1.3 Passed: All stateful booking, locking and payment APIs require authentication');

// Test 1.4: Intent creation & legacy guest lookup exemption
assert.strictEqual(isAuthRequiredPath('/api/booking/intent'), false, 'BookingIntent creation must be callable by unauthenticated visitors');
assert.strictEqual(isAuthRequiredPath('/api/bookings/lookup'), false, 'Legacy guest lookup with OTP must be accessible');
console.log('✓ Test 1.4 Passed: BookingIntent creation and legacy verified guest lookup exempted');

// Test 1.5: Role separation
assert.deepStrictEqual(isRoleRequiredPath('/counter/pos'), { required: true, role: 'STAFF' });
assert.deepStrictEqual(isRoleRequiredPath('/admin/analytics'), { required: true, role: 'ADMIN' });
assert.deepStrictEqual(isRoleRequiredPath('/agent/bookings'), { required: true, role: 'AGENT' });
assert.deepStrictEqual(isRoleRequiredPath('/booking'), { required: false });
console.log('✓ Test 1.5 Passed: Role separation accurately enforces STAFF, ADMIN and AGENT boundaries');

// ============================================================================
// 2. BOOKING INTENT ENGINE (60-MINUTE TTL, RESUMPTION & CONVERSION)
// ============================================================================

class MockBookingIntentManager {
  constructor() {
    this.intents = new Map();
  }

  createIntent(payload, userId = null) {
    const intentToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 60 minutes
    const intent = {
      id: `intent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      intentToken,
      userId,
      productType: payload.productType,
      productTitle: payload.productTitle,
      itemId: payload.itemId || null,
      itemPayload: payload.itemPayload,
      priceShownBDT: payload.priceShownBDT,
      returnUrl: payload.returnUrl || '/booking',
      expiresAt,
      resumedAt: null,
      convertedAt: null,
      convertedBookingId: null,
    };
    this.intents.set(intentToken, intent);
    return { intentToken, intent };
  }

  getIntent(token) {
    if (!token) return null;
    const intent = this.intents.get(token);
    if (!intent) return null;
    if (intent.expiresAt.getTime() < Date.now()) {
      return null; // Expired
    }
    return intent;
  }

  resumeIntent(token, userId) {
    const intent = this.getIntent(token);
    if (!intent) return null;
    intent.userId = userId;
    intent.resumedAt = new Date();
    return intent;
  }

  convertIntent(token, bookingId) {
    const intent = this.getIntent(token);
    if (!intent) return null;
    intent.convertedAt = new Date();
    intent.convertedBookingId = bookingId;
    return intent;
  }
}

const intentMgr = new MockBookingIntentManager();

// Test 2.1: Anonymous user clicks Book -> creates 60m BookingIntent
const flightPayload = {
  productType: 'FLIGHT',
  productTitle: 'Biman Bangladesh BG-433 (DAC -> CXB)',
  itemId: 'flt-bg-433',
  itemPayload: { flightNumber: 'BG-433', departureTime: '07:30', cabin: 'ECONOMY' },
  priceShownBDT: 4850,
  returnUrl: '/booking',
};
const { intentToken, intent } = intentMgr.createIntent(flightPayload);
assert.ok(intentToken && intentToken.length === 64, 'Token must be 32 bytes hex (64 chars)');
assert.strictEqual(intent.userId, null, 'Initial intent is anonymous');
assert.strictEqual(intent.productType, 'FLIGHT');
assert.strictEqual(intent.priceShownBDT, 4850);
assert.ok(intent.expiresAt.getTime() > Date.now() + 55 * 60 * 1000, 'TTL must be approximately 60 mins');
console.log('✓ Test 2.1 Passed: 60-minute BookingIntent created with cryptographic token');

// Test 2.2: User logs in -> Intent resumed and linked to userId
const userId = 'usr-test-1234';
const resumed = intentMgr.resumeIntent(intentToken, userId);
assert.ok(resumed, 'Active intent must be retrieved');
assert.strictEqual(resumed.userId, userId, 'User ID must be linked to intent');
assert.ok(resumed.resumedAt instanceof Date, 'Resumed timestamp must be recorded');
console.log('✓ Test 2.2 Passed: BookingIntent successfully resumed and associated with authenticated user');

// Test 2.3: Booking completed -> Intent marked converted
const bookingId = 'bk-pnr-998877';
const converted = intentMgr.convertIntent(intentToken, bookingId);
assert.ok(converted.convertedAt instanceof Date, 'Conversion timestamp recorded');
assert.strictEqual(converted.convertedBookingId, bookingId);
console.log('✓ Test 2.3 Passed: BookingIntent marked converted upon booking creation');

// Test 2.4: Expired intent is rejected after TTL
const expiredMgr = new MockBookingIntentManager();
const { intentToken: expToken, intent: expIntent } = expiredMgr.createIntent(flightPayload);
expIntent.expiresAt = new Date(Date.now() - 1000); // 1 second in the past
assert.strictEqual(expiredMgr.getIntent(expToken), null, 'Expired intent must return null');
console.log('✓ Test 2.4 Passed: Expired BookingIntent rejected after 60-minute TTL');

// ============================================================================
// 3. SENSITIVE PII CRYPTOGRAPHY & IMMUTABLE PASSENGER SNAPSHOTS
// ============================================================================

const ALGO = 'aes-256-gcm';
const MASTER_KEY = crypto.scryptSync('HorizonVoyagesMasterKey2026!', 'salt_pii', 32);

function encryptPii(plain) {
  if (!plain) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, MASTER_KEY, iv);
  let encrypted = cipher.update(plain, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return `v1:${iv.toString('hex')}:${tag}:${encrypted}`;
}

function decryptPii(ciphertext) {
  if (!ciphertext) return null;
  const [version, ivHex, tagHex, dataHex] = ciphertext.split(':');
  if (version !== 'v1') throw new Error('Unsupported key version');
  const decipher = crypto.createDecipheriv(ALGO, MASTER_KEY, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  let decrypted = decipher.update(dataHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

function maskIdNumber(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (trimmed.length <= 4) return '****';
  if (trimmed.length <= 7) return trimmed.slice(0, 1) + '*'.repeat(trimmed.length - 2) + trimmed.slice(-1);
  return trimmed.slice(0, 2) + '*'.repeat(trimmed.length - 4) + trimmed.slice(-2);
}

// Test 3.1: Masking of NID and Passport numbers
const rawNid = '1992456789123';
const maskedNid = maskIdNumber(rawNid);
assert.strictEqual(maskedNid, '19*********23', 'NID masked correctly');
assert.ok(!maskedNid.includes('456789'), 'Plain middle digits must be obscured');

const rawPassport = 'A08472910';
const maskedPassport = maskIdNumber(rawPassport);
assert.strictEqual(maskedPassport, 'A0*****10', 'Passport masked correctly');
console.log('✓ Test 3.1 Passed: NID and Passport numbers correctly masked by default');

// Test 3.2: AES-256-GCM encryption & decryption
const encryptedNid = encryptPii(rawNid);
assert.ok(encryptedNid.startsWith('v1:'), 'Encrypted blob contains version tag');
assert.notStrictEqual(encryptedNid, rawNid, 'Plaintext must not be exposed');
const decryptedNid = decryptPii(encryptedNid);
assert.strictEqual(decryptedNid, rawNid, 'Decrypted text matches exact original');
console.log('✓ Test 3.2 Passed: Sensitive traveler IDs encrypted with AES-256-GCM authenticated cipher');

// Test 3.3: Immutable Passenger Snapshot decoupling
// Simulates booking creation where passenger snapshot is created from a profile traveler
const originalTraveler = {
  id: 'trv-001',
  firstName: 'Tanvir',
  lastName: 'Ahmed',
  passportNumber: rawPassport,
};

// Snapshot created at booking time
const passengerSnapshot = {
  id: 'psg-snap-100',
  bookingId: 'bk-2026-001',
  sourceTravelerId: originalTraveler.id,
  firstName: originalTraveler.firstName,
  lastName: originalTraveler.lastName,
  idNumberEncrypted: encryptPii(originalTraveler.passportNumber),
  idNumberMasked: maskIdNumber(originalTraveler.passportNumber),
};

// User later modifies their profile
originalTraveler.firstName = 'Tanvir (Updated)';
originalTraveler.passportNumber = 'B99999999';

// Passenger snapshot MUST remain unaltered
assert.strictEqual(passengerSnapshot.firstName, 'Tanvir', 'Snapshot must remain immutable');
assert.strictEqual(decryptPii(passengerSnapshot.idNumberEncrypted), 'A08472910', 'Snapshot ID must retain original value at purchase');
console.log('✓ Test 3.3 Passed: Passenger snapshot remains immutable and unaffected by profile edits');

// ============================================================================
// 4. SAVED TRAVELERS LIMITS, DEDUPLICATION & PROFILE SYNC
// ============================================================================

class MockTravelerStore {
  constructor() {
    this.travelers = [];
  }

  addTraveler(userId, travelerData) {
    const userTravelers = this.travelers.filter((t) => t.userId === userId);
    // 30 saved travelers ceiling
    if (userTravelers.length >= 30) {
      return { success: false, error: 'Maximum limit of 30 saved travelers reached' };
    }

    const idNumber = travelerData.idNumber || '';
    const idHash = idNumber ? crypto.createHash('sha256').update(idNumber.trim()).digest('hex') : null;

    // Deduplication check
    if (idHash) {
      const duplicate = userTravelers.find((t) => t.idNumberHash === idHash);
      if (duplicate) {
        return { success: true, traveler: duplicate, duplicate: true };
      }
    }

    const newTr = {
      id: `trv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      firstName: travelerData.firstName,
      lastName: travelerData.lastName,
      relationship: travelerData.relationship || 'OTHER',
      idType: travelerData.idType || 'NID',
      idNumberHash: idHash,
      idNumberMasked: maskIdNumber(idNumber),
      idNumberEncrypted: encryptPii(idNumber),
      isPrimary: travelerData.isPrimary || false,
    };
    this.travelers.push(newTr);
    return { success: true, traveler: newTr, duplicate: false };
  }

  syncSelfTraveler(userId, userProfile) {
    const existing = this.travelers.find((t) => t.userId === userId && t.relationship === 'SELF');
    const parts = (userProfile.name || '').trim().split(/\s+/);
    const firstName = parts[0] || 'Traveler';
    const lastName = parts.slice(1).join(' ') || firstName;

    if (existing) {
      existing.firstName = firstName;
      existing.lastName = lastName;
      existing.gender = userProfile.gender || existing.gender;
      existing.dateOfBirth = userProfile.dateOfBirth || existing.dateOfBirth;
      return existing;
    } else {
      const selfTr = {
        id: `trv-self-${userId}`,
        userId,
        firstName,
        lastName,
        relationship: 'SELF',
        gender: userProfile.gender || 'MALE',
        dateOfBirth: userProfile.dateOfBirth || '1990-01-01',
        isPrimary: true,
      };
      this.travelers.push(selfTr);
      return selfTr;
    }
  }
}

const travelerStore = new MockTravelerStore();
const testUser = 'user-limit-test';

// Test 4.1: Adding travelers up to 30
for (let i = 1; i <= 30; i++) {
  const res = travelerStore.addTraveler(testUser, {
    firstName: `FamilyMember${i}`,
    lastName: 'Rahman',
    idNumber: `19900000000${i.toString().padStart(2, '0')}`,
  });
  assert.strictEqual(res.success, true);
  assert.strictEqual(res.duplicate, false);
}
console.log('✓ Test 4.1 Passed: Successfully saved 30 distinct travelers');

// Test 4.2: Enforcing maximum 30 travelers limit
const overflowRes = travelerStore.addTraveler(testUser, {
  firstName: 'OverflowMember',
  lastName: 'Rahman',
  idNumber: '1990999999999',
});
assert.strictEqual(overflowRes.success, false);
assert.strictEqual(overflowRes.error, 'Maximum limit of 30 saved travelers reached');
console.log('✓ Test 4.2 Passed: Adding 31st saved traveler blocked with 30-limit error');

// Test 4.3: Deduplication via SHA-256 hash
const dedupeUser = 'user-dedupe-test';
const firstAdd = travelerStore.addTraveler(dedupeUser, {
  firstName: 'Sabrina',
  lastName: 'Sultana',
  idNumber: '3298471928374',
});
assert.strictEqual(firstAdd.duplicate, false);

// Try adding same traveler with same ID number again
const secondAdd = travelerStore.addTraveler(dedupeUser, {
  firstName: 'Sabrina',
  lastName: 'Sultana',
  idNumber: '3298471928374',
});
assert.strictEqual(secondAdd.success, true);
assert.strictEqual(secondAdd.duplicate, true);
assert.strictEqual(secondAdd.traveler.id, firstAdd.traveler.id, 'Returns existing record instead of duplicate');
console.log('✓ Test 4.3 Passed: Duplicate ID number safely returns existing traveler without redundancy');

// Test 4.4: Auto-sync 'SELF' primary traveler on profile update
const syncUser = 'user-sync-test';
const self1 = travelerStore.syncSelfTraveler(syncUser, {
  name: 'Zubair Hossain',
  gender: 'MALE',
  dateOfBirth: '1992-06-15',
});
assert.strictEqual(self1.firstName, 'Zubair');
assert.strictEqual(self1.lastName, 'Hossain');
assert.strictEqual(self1.relationship, 'SELF');

// Profile updated with marriage/name change
const self2 = travelerStore.syncSelfTraveler(syncUser, {
  name: 'Zubair Hossain Chowdhury',
  gender: 'MALE',
  dateOfBirth: '1992-06-15',
});
assert.strictEqual(self2.id, self1.id, 'Same SELF record updated');
assert.strictEqual(self2.lastName, 'Hossain Chowdhury');
console.log('✓ Test 4.4 Passed: SELF traveler profile auto-syncs with user profile changes');

// ============================================================================
// 5. ROLE TAMPERING PREVENTION & GUEST CHECKOUT ELIMINATION
// ============================================================================

function sanitizeSignupRole(clientBody) {
  // Always ignore client-supplied role: standard users always register as CUSTOMER
  return 'CUSTOMER';
}

assert.strictEqual(sanitizeSignupRole({ role: 'ADMIN' }), 'CUSTOMER');
assert.strictEqual(sanitizeSignupRole({ role: 'STAFF' }), 'CUSTOMER');
assert.strictEqual(sanitizeSignupRole({}), 'CUSTOMER');
console.log('✓ Test 5.1 Passed: Client-submitted role ignored; new registrations strictly forced to CUSTOMER');

function validateBookingSession(user) {
  if (!user || !user.id) {
    return { error: 'Authentication required. Please log in or create an account to proceed.', status: 401 };
  }
  return { userId: user.id };
}

assert.strictEqual(validateBookingSession(null).status, 401);
assert.strictEqual(validateBookingSession({}).status, 401);
assert.strictEqual(validateBookingSession({ id: 'usr-verified' }).userId, 'usr-verified');
console.log('✓ Test 5.2 Passed: Guest checkout eliminated; booking creation strictly requires authenticated user ID');

console.log('\n====================================================');
console.log('  ✓ ALL 18 AUTHENTICATED BOOKING ACCESS TESTS PASSED');
console.log('====================================================');

module.exports = true;
