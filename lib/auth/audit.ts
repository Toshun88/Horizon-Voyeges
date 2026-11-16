import prisma from '@/lib/prisma';
import { redactPayload } from '@/lib/crypto';

export interface SecurityEventInput {
  userId?: string | null;
  action:
    | 'SIGNUP'
    | 'LOGIN'
    | 'FAILED_LOGIN'
    | 'LOGOUT'
    | 'OTP_ISSUED'
    | 'OTP_VERIFIED'
    | 'PASSWORD_RESET_REQUEST'
    | 'PASSWORD_RESET_COMPLETE'
    | 'PASSWORD_CHANGED'
    | 'EMAIL_CHANGED'
    | 'PHONE_CHANGED'
    | '2FA_ENABLED'
    | '2FA_DISABLED'
    | '2FA_RESET_ADMIN'
    | 'SESSION_REVOKED'
    | 'ROLE_CHANGED'
    | 'USER_SUSPENDED'
    | 'PII_ACCESS'
    | 'DATA_EXPORT'
    | 'ACCOUNT_DELETION_SCHEDULED'
    | 'ACCOUNT_ANONYMIZED'
    | 'GUEST_BOOKINGS_MERGED'
    | 'AGENT_APPLICATION';
  actor?: string;
  entityType?: 'USER' | 'SESSION' | 'BOOKING' | 'TRAVELER' | 'AGENT';
  entityId?: string;
  details?: Record<string, any>;
  ipAddress?: string | null;
  userAgent?: string | null;
  severity?: 'INFO' | 'WARN' | 'CRITICAL';
}

export async function logSecurityEvent(input: SecurityEventInput): Promise<void> {
  try {
    const safeDetails = redactPayload(input.details || {});
    await prisma.auditLog.create({
      data: {
        userId: input.userId || null,
        action: input.action,
        actor: input.actor || 'USER',
        entityType: input.entityType || 'USER',
        entityId: input.entityId || input.userId || 'ANONYMOUS',
        detailsJson: JSON.stringify(safeDetails),
        ipAddress: input.ipAddress || null,
        userAgent: input.userAgent || null,
        severity: input.severity || 'INFO',
      },
    });
  } catch (err) {
    console.warn('[AuditLog] Failed to record security event:', (err as Error).message);
  }
}
