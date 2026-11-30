import crypto from 'crypto';
import { getServerConfig } from './serverConfig';

/**
 * AES-256-GCM Encryption / Decryption for sensitive traveler info (passport, NID, birth reg, DOB)
 * Supports key versioning & rotation (format: v{version}:{ivHex}:{authTagHex}:{encryptedHex}
 * and legacy 3-part {ivHex}:{authTagHex}:{encryptedHex})
 */
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM

function deriveBufferFromHexOrPassphrase(rawKey: string | undefined, fallbackSalt: string): Buffer {
  if (!rawKey || rawKey.length < 64) {
    return crypto.scryptSync(rawKey || 'horizon_default_dev_key', fallbackSalt, 32);
  }
  return Buffer.from(rawKey.slice(0, 64), 'hex');
}

function getActiveKey(): { key: Buffer; version: number } {
  const config = getServerConfig();
  return {
    key: deriveBufferFromHexOrPassphrase(config.DATA_ENCRYPTION_KEY, 'horizon_salt'),
    version: config.DATA_ENCRYPTION_KEY_VERSION || 1,
  };
}

function getPreviousKey(): Buffer | null {
  const config = getServerConfig();
  if (!config.DATA_ENCRYPTION_KEY_PREVIOUS) return null;
  return deriveBufferFromHexOrPassphrase(config.DATA_ENCRYPTION_KEY_PREVIOUS, 'horizon_prev_salt');
}

export function encryptData(plainText: string, explicitKeyHex?: string, explicitVersion?: number): string {
  if (!plainText) return '';
  const active = explicitKeyHex
    ? { key: deriveBufferFromHexOrPassphrase(explicitKeyHex, 'horizon_salt'), version: explicitVersion || 1 }
    : getActiveKey();

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, active.key, iv);

  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `v${active.version}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

function decryptWithKey(ivHex: string, authTagHex: string, encryptedHex: string, key: Buffer): string {
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function decryptData(cipherText: string, explicitKeyHex?: string, previousKeyHex?: string): string {
  if (!cipherText || !cipherText.includes(':')) return cipherText;
  try {
    const parts = cipherText.split(':');
    let ivHex = '';
    let authTagHex = '';
    let encryptedHex = '';

    if (parts.length === 4 && parts[0].startsWith('v')) {
      [, ivHex, authTagHex, encryptedHex] = parts;
    } else if (parts.length === 3) {
      [ivHex, authTagHex, encryptedHex] = parts;
    } else {
      return cipherText;
    }

    const primaryKey = explicitKeyHex
      ? deriveBufferFromHexOrPassphrase(explicitKeyHex, 'horizon_salt')
      : getActiveKey().key;

    try {
      return decryptWithKey(ivHex, authTagHex, encryptedHex, primaryKey);
    } catch (primaryErr) {
      const fallbackKey = previousKeyHex
        ? deriveBufferFromHexOrPassphrase(previousKeyHex, 'horizon_prev_salt')
        : getPreviousKey();

      if (fallbackKey) {
        return decryptWithKey(ivHex, authTagHex, encryptedHex, fallbackKey);
      }
      throw primaryErr;
    }
  } catch {
    return '[ENCRYPTED]';
  }
}

/**
 * Re-encrypts a ciphertext with the current active key version (key rotation helper)
 */
export function rotateEncryptedData(
  cipherText: string,
  newKeyHex?: string,
  oldKeyHex?: string,
  newVersion = 2
): { rotatedCipherText: string; keyVersion: number } {
  const plain = decryptData(cipherText, newKeyHex, oldKeyHex);
  if (plain === '[ENCRYPTED]') {
    throw new Error('Cannot rotate key: decryption failed with both current and previous keys');
  }
  const rotatedCipherText = encryptData(plain, newKeyHex, newVersion);
  return { rotatedCipherText, keyVersion: newVersion };
}

/**
 * Mask sensitive data for logs and UI display
 * e.g. "A12345678" -> "A1****78"
 */
export function maskSensitive(str: string | null | undefined, visibleChars = 4): string {
  if (!str) return '';
  if (str.length <= visibleChars) return '****';
  const prefix = str.slice(0, 2);
  const suffix = str.slice(-2);
  const maskedLength = Math.max(str.length - 4, 3);
  return `${prefix}${'*'.repeat(maskedLength)}${suffix}`;
}

/**
 * Mask NID / Passport / Birth Registration keeping only last 4 digits visible
 * e.g. "1992456789123" -> "*********9123"
 */
export function maskIdNumber(str: string | null | undefined): string {
  if (!str) return '';
  const cleaned = str.trim();
  if (cleaned.length <= 4) return '****';
  const suffix = cleaned.slice(-4);
  const maskedLen = Math.max(4, cleaned.length - 4);
  return `${'*'.repeat(maskedLen)}${suffix}`;
}

/**
 * SHA-256 one-way hash for OTPs, reset tokens, verification tokens, and session tokens
 */
export function hashToken(rawToken: string): string {
  const config = getServerConfig();
  return crypto
    .createHmac('sha256', config.AUTH_SECRET || 'horizon_auth_secret')
    .update(rawToken)
    .digest('hex');
}

/**
 * Constant-time string comparison to prevent timing side-channel attacks
 */
export function constantTimeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare bufA with itself so timing remains uniform before returning false
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Redact sensitive fields from JSON payloads before persisting or logging
 */
export function redactPayload(payload: any): any {
  if (!payload || typeof payload !== 'object') return payload;

  const sensitiveKeys = [
    'password',
    'passwordhash',
    'currentpassword',
    'newpassword',
    'store_passwd',
    'app_secret',
    'cardnumber',
    'card_number',
    'cvv',
    'cardcvv',
    'mfspin',
    'pin',
    'otp',
    'code',
    'token',
    'resettoken',
    'recoverycode',
    'totpsecret',
    'private_key',
    'nagad_private_key',
    'nidnumber',
    'passportnumber',
    'birthregistration',
  ];

  const clone = Array.isArray(payload) ? [...payload] : { ...payload };

  for (const key of Object.keys(clone)) {
    if (sensitiveKeys.includes(key.toLowerCase())) {
      clone[key] = '[REDACTED]';
    } else if (typeof clone[key] === 'object' && clone[key] !== null) {
      clone[key] = redactPayload(clone[key]);
    }
  }

  return clone;
}

/**
 * MD5 hash generator
 */
export function md5(data: string): string {
  return crypto.createHash('md5').update(data).digest('hex');
}

/**
 * SHA256 HMAC generator
 */
export function hmacSha256(data: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}

/**
 * Safely resolves plaintext document ID (NID / Birth Cert / Passport) from a Traveler record.
 */
export function resolveTravelerPlainId(t: any): {
  plainId: string;
  nidNumber: string;
  passportNumber: string;
} {
  let plainId = '';
  if (t?.idNumberEncrypted) {
    const dec = decryptData(t.idNumberEncrypted);
    if (dec && dec !== '[ENCRYPTED]' && !dec.includes('*')) {
      plainId = dec;
    }
  }
  if (!plainId && t?.encryptedData) {
    const decBlob = decryptData(t.encryptedData);
    if (decBlob && decBlob !== '[ENCRYPTED]') {
      try {
        const parsed = JSON.parse(decBlob);
        if (parsed?.idNumber && !String(parsed.idNumber).includes('*')) {
          plainId = String(parsed.idNumber);
        }
      } catch {}
    }
  }

  const rawNid = t?.nidNumber && !String(t.nidNumber).includes('*') ? String(t.nidNumber) : '';
  const rawPassport =
    t?.passportNumber && !String(t.passportNumber).includes('*') ? String(t.passportNumber) : '';

  const isPassport = t?.idType === 'PASSPORT';
  const resolvedNid = (!isPassport ? plainId : '') || rawNid || (!isPassport ? '' : '');
  const resolvedPassport = (isPassport ? plainId : '') || rawPassport;

  return {
    plainId: plainId || rawNid || rawPassport || '',
    nidNumber: resolvedNid || '',
    passportNumber: resolvedPassport || '',
  };
}
