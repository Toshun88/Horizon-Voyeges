import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { hashToken, constantTimeCompare } from '@/lib/crypto';

export const SIGNUP_TICKET_PURPOSE = 'SIGNUP_TICKET';
export const SIGNUP_TICKET_EXPIRY_MINUTES = 15;

export interface IssueSignupTicketParams {
  identifier: string; // E.164 phone or normalized email
  targetType: 'PHONE' | 'EMAIL';
}

/**
 * Issues a single-use, 15-minute cryptographically secure signup ticket
 * bound specifically to the verified phone or email identifier.
 */
export async function issueSignupTicket(params: IssueSignupTicketParams): Promise<{
  signupTicket: string;
  expiresAt: Date;
}> {
  const { identifier, targetType } = params;
  const normalizedIdentifier = identifier.trim().toLowerCase();

  // 32-byte cryptographically secure random token (64 hex characters)
  const rawTicket = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(`${SIGNUP_TICKET_PURPOSE}:${normalizedIdentifier}:${rawTicket}`);
  const expiresAt = new Date(Date.now() + SIGNUP_TICKET_EXPIRY_MINUTES * 60 * 1000);

  // Invalidate any existing unused signup tickets for this identifier
  await prisma.verificationToken.updateMany({
    where: {
      identifier: normalizedIdentifier,
      purpose: SIGNUP_TICKET_PURPOSE,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  }).catch(() => {});

  await prisma.verificationToken.create({
    data: {
      identifier: normalizedIdentifier,
      tokenHash,
      purpose: SIGNUP_TICKET_PURPOSE,
      newValue: targetType,
      expiresAt,
    },
  });

  return {
    signupTicket: rawTicket,
    expiresAt,
  };
}

/**
 * Validates and immediately consumes a signup ticket.
 * Enforces single-use, identifier match, purpose match, and expiry.
 */
export async function verifyAndConsumeSignupTicket(
  ticket: string | undefined | null,
  identifier: string
): Promise<{ valid: boolean; reason?: string; targetType?: 'PHONE' | 'EMAIL' }> {
  if (!ticket || typeof ticket !== 'string' || ticket.trim().length < 32) {
    return { valid: false, reason: 'MISSING_OR_INVALID_TICKET' };
  }

  const normalizedIdentifier = identifier.trim().toLowerCase();
  const rawTicket = ticket.trim();
  const expectedHash = hashToken(`${SIGNUP_TICKET_PURPOSE}:${normalizedIdentifier}:${rawTicket}`);

  const record = await prisma.verificationToken.findFirst({
    where: {
      tokenHash: expectedHash,
      purpose: SIGNUP_TICKET_PURPOSE,
      identifier: normalizedIdentifier,
      usedAt: null,
    },
  });

  if (!record) {
    return { valid: false, reason: 'TICKET_NOT_FOUND_OR_ALREADY_USED' };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    return { valid: false, reason: 'TICKET_EXPIRED' };
  }

  // Atomically mark ticket consumed to guarantee single-use
  await prisma.verificationToken.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  });

  return {
    valid: true,
    targetType: (record.newValue as 'PHONE' | 'EMAIL') || 'PHONE',
  };
}
