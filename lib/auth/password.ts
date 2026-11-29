import crypto from 'crypto';
export { evaluatePasswordStrength, type PasswordStrengthResult } from './passwordStrength';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

/**
 * Hashes a plaintext password using memory-hard scrypt KDF
 * Format: $scrypt$N=16384,r=8,p=1$<saltHex>$<derivedKeyHex>
 */
export function hashPassword(password: string): string {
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

/**
 * Constant-time password verification against stored scrypt hash.
 * Always performs a dummy scrypt derivation when hash is missing to prevent user-enumeration timing leaks.
 */
export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith('$scrypt$')) {
    // Perform dummy work for constant-time anti-enumeration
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
    // ['', 'scrypt', 'N=16384,r=8,p=1', saltHex, hashHex]
    if (parts.length !== 5) return false;
    const salt = Buffer.from(parts[3], 'hex');
    const expectedHash = Buffer.from(parts[4], 'hex');

    const derived = crypto.scryptSync(password, salt, expectedHash.length, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });

    if (derived.length !== expectedHash.length) return false;
    return crypto.timingSafeEqual(derived, expectedHash);
  } catch {
    return false;
  }
}
