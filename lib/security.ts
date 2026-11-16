import prisma from './prisma';
import { getServerConfig } from './serverConfig';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();

export class SecurityService {
  /**
   * In-memory sliding window rate limiter
   * @param key IP or client identifier
   * @param limit Maximum requests in window
   * @param windowMs Window in milliseconds (e.g. 60,000 for 1 minute)
   */
  static checkRateLimit(key: string, limit = 60, windowMs = 60000): { allowed: boolean; remaining: number } {
    const now = Date.now();
    const entry = rateLimitMap.get(key);

    if (!entry || entry.resetAt < now) {
      rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: limit - 1 };
    }

    if (entry.count >= limit) {
      return { allowed: false, remaining: 0 };
    }

    entry.count += 1;
    return { allowed: true, remaining: limit - entry.count };
  }

  /**
   * Write an entry to the Audit Log
   */
  static async logAudit(entry: {
    action: string;
    actor: 'USER' | 'ADMIN' | 'SYSTEM' | 'GATEWAY_WEBHOOK';
    entityType: 'BOOKING' | 'PAYMENT' | 'TRAVELER' | 'INVENTORY' | 'PRIVACY';
    entityId: string;
    details: any;
    ipAddress?: string;
  }): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          action: entry.action,
          actor: entry.actor,
          entityType: entry.entityType,
          entityId: entry.entityId,
          detailsJson: JSON.stringify(entry.details),
          ipAddress: entry.ipAddress || null,
        },
      });
    } catch (e) {
      console.error('[SecurityService] Failed to write audit log:', e);
    }
  }

  /**
   * Verify admin role / credentials
   */
  static verifyAdmin(providedPasscode: string | null | undefined): boolean {
    if (!providedPasscode) return false;
    const config = getServerConfig();
    return providedPasscode === config.ADMIN_PASSCODE;
  }
}
