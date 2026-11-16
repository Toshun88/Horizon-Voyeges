import crypto from 'crypto';
import { constantTimeCompare, hashToken } from '@/lib/crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(encoded: string): Buffer {
  const cleaned = encoded.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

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

/**
 * Generates a 160-bit Base32 TOTP secret and otpauth:// URI for Authenticator apps
 */
export function generateTotpSecret(accountIdentifier: string, issuer = 'Horizon Voyages'): {
  secret: string;
  otpauthUri: string;
} {
  const randomBytes = crypto.randomBytes(20);
  const secret = base32Encode(randomBytes);
  const label = encodeURIComponent(`${issuer}:${accountIdentifier}`);
  const otpauthUri = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  return { secret, otpauthUri };
}

/**
 * Computes RFC 6238 6-digit TOTP code for a given 30-second time step
 */
export function computeTotpCodeAtStep(secretBase32: string, stepCounter: number): string {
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

/**
 * Verifies a 6-digit TOTP code with ±1 window tolerance (30s step)
 */
export function verifyTotpCode(secretBase32: string, token: string, nowMs = Date.now()): boolean {
  const cleaned = (token || '').trim();
  if (!/^\d{6}$/.test(cleaned) || !secretBase32) return false;

  const currentStep = Math.floor(nowMs / 1000 / 30);
  for (const offset of [-1, 0, 1]) {
    const candidate = computeTotpCodeAtStep(secretBase32, currentStep + offset);
    if (constantTimeCompare(candidate, cleaned)) {
      return true;
    }
  }
  return false;
}

/**
 * Generates 8 single-use recovery codes (e.g. "HV9A-4K2M") and their SHA-256 hashes
 */
export function generateRecoveryCodes(count = 8): {
  plainCodes: string[];
  codeHashes: string[];
} {
  const plainCodes: string[] = [];
  const codeHashes: string[] = [];

  for (let i = 0; i < count; i++) {
    const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const code = `HV${part1}-${part2}`;
    plainCodes.push(code);
    codeHashes.push(hashToken(`RECOVERY:${code}`));
  }

  return { plainCodes, codeHashes };
}

export function hashRecoveryCode(code: string): string {
  const normalized = code.trim().toUpperCase();
  return hashToken(`RECOVERY:${normalized}`);
}
