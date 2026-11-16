import crypto from 'crypto';

/**
 * Common weak passwords list (normalized lowercase)
 * Checked during signup and password change to prevent trivial credential stuffing
 */
const COMMON_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password1',
  'password123',
  'qwerty123',
  'qwertyuiop',
  'iloveyou',
  'admin123',
  'admin1234',
  'welcome123',
  'letmein123',
  'bangladesh',
  'bangladesh1',
  'bangladesh123',
  'dhaka123',
  'dhaka1234',
  'horizon123',
  '00000000',
  '11111111',
  'abcdefgh',
  'abcd1234',
  'passw0rd',
  'football1',
  'cricket123',
]);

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

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too Short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  isCommon: boolean;
  valid: boolean;
  feedback: string;
}

/**
 * Evaluates password strength:
 * - Minimum 8 characters
 * - Checks against common-password list
 * - Does NOT force arbitrary special-character rules
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password || password.length < 8) {
    return {
      score: 0,
      label: 'Too Short',
      isCommon: false,
      valid: false,
      feedback: 'Use at least 8 characters',
    };
  }

  const normalized = password.trim().toLowerCase();
  if (COMMON_PASSWORDS.has(normalized) || /^(\d)\1+$/.test(normalized)) {
    return {
      score: 1,
      label: 'Weak',
      isCommon: true,
      valid: false,
      feedback: 'This password is too common. Choose a more unique phrase or combination.',
    };
  }

  let points = 1;
  if (password.length >= 10) points++;
  if (password.length >= 14) points++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points++;
  if (/\d/.test(password)) points++;
  if (/[^a-zA-Z0-9]/.test(password)) points++;

  const score = Math.min(4, Math.max(2, Math.floor(points / 1.3))) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<number, PasswordStrengthResult['label']> = {
    0: 'Too Short',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score,
    label: labels[score],
    isCommon: false,
    valid: true,
    feedback: score >= 3 ? 'Strong password' : 'Good — longer phrases make it even stronger',
  };
}
