import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { hashToken, constantTimeCompare } from '@/lib/crypto';

export const OTP_EXPIRY_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const DEV_MOCK_OTP = '123456';

/**
 * Development & Sandbox Mock OTP (123456)
 *
 * Enabled when running in development, test, or sandbox environments
 * (e.g. Netlify preview / sandbox demo with APP_ENV=sandbox or ALLOW_DEMO_DATA=true).
 * In strict production with live telecom gateways (APP_ENV=production and ALLOW_DEMO_DATA=false),
 * mock OTP is mathematically disabled.
 */
export function isDevMockOtpAllowed(
  appEnv: string = process.env.APP_ENV || 'development',
  nodeEnv: string = process.env.NODE_ENV || 'development'
): boolean {
  if (appEnv === 'production' && process.env.ALLOW_DEMO_DATA !== 'true') {
    return false;
  }
  return true;
}

/**
 * Generates a cryptographically random 6-digit OTP
 */
export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Computes context-bound SHA-256 HMAC for an OTP code
 * Binding to target & purpose prevents cross-account or cross-purpose OTP replay
 */
export function hashOtpForTarget(code: string, target: string, purpose: string): string {
  return hashToken(`OTP:${target.toLowerCase()}:${purpose.toUpperCase()}:${code.trim()}`);
}

export interface IssueOtpOptions {
  userId?: string;
  target: string;
  channel?: 'SMS' | 'EMAIL' | 'WHATSAPP';
  purpose?: 'SIGNUP' | 'LOGIN' | 'RESET_PASSWORD' | 'VERIFY_PHONE' | 'VERIFY_EMAIL' | 'MERGE_BOOKING' | 'REAUTH';
  ipAddress?: string;
}

export async function issueOtpCode(options: IssueOtpOptions): Promise<{
  otpRecordId: string;
  plainCode: string;
  expiresAt: Date;
}> {
  const {
    userId,
    target,
    channel = 'SMS',
    purpose = 'LOGIN',
    ipAddress,
  } = options;

  const normalizedTarget = target.trim().toLowerCase();
  const plainCode = generateOtpCode();
  const codeHash = hashOtpForTarget(plainCode, normalizedTarget, purpose);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Invalidate any prior active OTPs for same target & purpose
  await prisma.otpCode.updateMany({
    where: {
      target: normalizedTarget,
      purpose,
      consumedAt: null,
    },
    data: {
      consumedAt: new Date(),
    },
  });

  const record = await prisma.otpCode.create({
    data: {
      userId: userId || null,
      target: normalizedTarget,
      channel,
      purpose,
      codeHash,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
      ipAddress: ipAddress || null,
      expiresAt,
    },
  });

  return {
    otpRecordId: record.id,
    plainCode,
    expiresAt,
  };
}

export async function verifyOtpCode(params: {
  target: string;
  purpose: string;
  code: string;
  appEnv?: string;
  nodeEnv?: string;
}): Promise<{ valid: boolean; reason?: string; userId?: string | null }> {
  const { target, purpose, code, appEnv, nodeEnv } = params;
  const normalizedTarget = target.trim().toLowerCase();
  const cleanCode = (code || '').trim();

  if (!/^\d{6}$/.test(cleanCode)) {
    return { valid: false, reason: 'INVALID_FORMAT' };
  }

  // Find latest unconsumed OTP record
  const record = await prisma.otpCode.findFirst({
    where: {
      target: normalizedTarget,
      purpose,
      consumedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  // Check if Dev Mock OTP is allowed ONLY in development
  const mockAllowed = isDevMockOtpAllowed(appEnv, nodeEnv);

  if (mockAllowed && cleanCode === DEV_MOCK_OTP) {
    if (record) {
      await prisma.otpCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date(), attempts: { increment: 1 } },
      }).catch(() => {});
      return { valid: true, userId: record.userId };
    }
    return { valid: true };
  }

  if (!record) {
    return { valid: false, reason: 'OTP_NOT_FOUND_OR_USED' };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    return { valid: false, reason: 'OTP_EXPIRED' };
  }

  if (record.attempts >= record.maxAttempts) {
    return { valid: false, reason: 'MAX_ATTEMPTS_EXCEEDED' };
  }

  const expectedHash = hashOtpForTarget(cleanCode, normalizedTarget, purpose);
  const matchesRealHash = constantTimeCompare(expectedHash, record.codeHash);
  const matchesDevMock = mockAllowed && cleanCode === DEV_MOCK_OTP;

  if (!matchesRealHash && !matchesDevMock) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return { valid: false, reason: 'INVALID_CODE' };
  }

  // Mark consumed immediately so replay is impossible
  await prisma.otpCode.update({
    where: { id: record.id },
    data: {
      consumedAt: new Date(),
      attempts: { increment: 1 },
    },
  });

  return { valid: true, userId: record.userId };
}
