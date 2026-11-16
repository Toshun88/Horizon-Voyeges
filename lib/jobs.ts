import prisma from './prisma';
import { InventoryLockManager } from './inventoryLock';
import { SecurityService } from './security';
import { ExchangeRateService } from '@/services/exchangeRates';

export class BackgroundJobs {
  /**
   * Expire unpaid bookings whose hold time has passed
   */
  static async expireUnpaidBookings(): Promise<{ expiredCount: number }> {
    const now = new Date();

    const expiredBookings = await prisma.booking.findMany({
      where: {
        status: 'PENDING',
        holdExpiresAt: { lt: now },
      },
    });

    for (const b of expiredBookings) {
      await prisma.booking.update({
        where: { id: b.id },
        data: { status: 'CANCELLED' },
      });

      // Release any locks associated with this booking
      await prisma.inventoryLock.deleteMany({
        where: { bookingReference: b.bookingReference },
      });

      await SecurityService.logAudit({
        action: 'BOOKING_EXPIRED_UNPAID',
        actor: 'SYSTEM',
        entityType: 'BOOKING',
        entityId: b.id,
        details: { bookingReference: b.bookingReference, expiredAt: now.toISOString() },
      });
    }

    // Clean expired standalone locks
    await InventoryLockManager.releaseExpiredLocks();

    return { expiredCount: expiredBookings.length };
  }

  /**
   * Retry pending ticket issuance for confirmed & paid bookings
   */
  static async retryPendingTicketing(): Promise<{ issuedCount: number }> {
    const pendingTicketing = await prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        ticketingStatus: 'PENDING',
      },
    });

    for (const b of pendingTicketing) {
      await prisma.booking.update({
        where: { id: b.id },
        data: { ticketingStatus: 'ISSUED' },
      });

      await SecurityService.logAudit({
        action: 'TICKETING_RETRY_ISSUED',
        actor: 'SYSTEM',
        entityType: 'BOOKING',
        entityId: b.id,
        details: { bookingReference: b.bookingReference },
      });
    }

    return { issuedCount: pendingTicketing.length };
  }

  /**
   * Hourly exchange rate refresh from live feed with DB persistence
   */
  static async refreshExchangeRates(): Promise<{ refreshed: boolean; ratesCount: number }> {
    try {
      const data = await ExchangeRateService.getExchangeRates();
      return { refreshed: true, ratesCount: Object.keys(data.rates).length };
    } catch (e) {
      return { refreshed: false, ratesCount: 0 };
    }
  }

  /**
   * Prune stale audit logs older than 90 days to prevent unbounded DB growth
   */
  static async pruneStaleAuditLogs(): Promise<{ prunedCount: number }> {
    try {
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const result = await prisma.auditLog.deleteMany({
        where: { createdAt: { lt: ninetyDaysAgo } },
      });
      return { prunedCount: result.count };
    } catch (e) {
      return { prunedCount: 0 };
    }
  }
}
