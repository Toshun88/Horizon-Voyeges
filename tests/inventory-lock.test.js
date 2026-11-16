const assert = require('assert');

class MemoryLockManager {
  constructor() {
    this.locks = new Map();
  }

  acquireLock(lockKey, bookingReference, durationMs = 1800000) {
    const now = Date.now();
    const existing = this.locks.get(lockKey);

    if (existing && existing.expiresAt > now) {
      if (existing.bookingReference !== bookingReference) {
        return { success: false, error: 'Resource locked by another booking' };
      }
      existing.expiresAt = now + durationMs;
      return { success: true, renewed: true };
    }

    this.locks.set(lockKey, {
      bookingReference,
      expiresAt: now + durationMs,
    });
    return { success: true, renewed: false };
  }

  releaseLock(lockKey) {
    return this.locks.delete(lockKey);
  }
}

console.log('--- RUNNING INVENTORY LOCK & CONCURRENCY TESTS ---');

const manager = new MemoryLockManager();
const seatKey = 'BUS:DHAKA-COX:2026-11-20:B1';

// Test 1: Booking A acquires seat lock
const lockA = manager.acquireLock(seatKey, 'HV-BOOKING-A');
assert.strictEqual(lockA.success, true);
console.log('✓ Test 1 Passed: Booking A successfully acquired seat lock');

// Test 2: Booking B tries to lock the same seat -> must be blocked
const lockB = manager.acquireLock(seatKey, 'HV-BOOKING-B');
assert.strictEqual(lockB.success, false);
console.log('✓ Test 2 Passed: Booking B concurrently blocked from double-booking locked seat');

// Test 3: Booking A extends/renews lock
const lockARenew = manager.acquireLock(seatKey, 'HV-BOOKING-A');
assert.strictEqual(lockARenew.success, true);
assert.strictEqual(lockARenew.renewed, true);
console.log('✓ Test 3 Passed: Booking A allowed to renew its own active lock');

// Test 4: Release lock and allow Booking B
manager.releaseLock(seatKey);
const lockBAfterRelease = manager.acquireLock(seatKey, 'HV-BOOKING-B');
assert.strictEqual(lockBAfterRelease.success, true);
console.log('✓ Test 4 Passed: Seat successfully acquired by Booking B after lock released');

console.log('All inventory lock tests passed successfully!\n');
