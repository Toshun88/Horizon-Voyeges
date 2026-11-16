import prisma from './prisma';

export interface LockResult {
  success: boolean;
  lockKey: string;
  error?: string;
  expiresAt?: Date;
}

export class InventoryLockManager {
  /**
   * Acquire an exclusive lock on an inventory resource (bus seat, launch cabin, hotel room)
   */
  static async acquireLock(
    resourceType: 'HOTEL_ROOM' | 'BUS_SEAT' | 'LAUNCH_CABIN',
    resourceId: string,
    lockKey: string,
    bookingReference: string,
    durationMinutes = 30
  ): Promise<LockResult> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000);

    try {
      return await prisma.$transaction(async (tx) => {
        // Check for active unexpired lock
        const existingLock = await tx.inventoryLock.findUnique({
          where: { lockKey },
        });

        if (existingLock && existingLock.expiresAt > now) {
          if (existingLock.bookingReference !== bookingReference) {
            return {
              success: false,
              lockKey,
              error: `Resource is temporarily locked by another booking until ${existingLock.expiresAt.toISOString()}`,
            };
          }
          // Same booking renewing or extending lock
          await tx.inventoryLock.update({
            where: { lockKey },
            data: { expiresAt },
          });
          return { success: true, lockKey, expiresAt };
        }

        // Upsert new lock
        await tx.inventoryLock.upsert({
          where: { lockKey },
          create: {
            resourceType,
            resourceId,
            lockKey,
            bookingReference,
            expiresAt,
          },
          update: {
            bookingReference,
            expiresAt,
            createdAt: now,
          },
        });

        return { success: true, lockKey, expiresAt };
      });
    } catch (err: any) {
      console.error('[InventoryLockManager] Error acquiring lock:', err);
      return { success: false, lockKey, error: err.message };
    }
  }

  /**
   * Release an acquired inventory lock
   */
  static async releaseLock(lockKey: string): Promise<boolean> {
    try {
      await prisma.inventoryLock.deleteMany({
        where: { lockKey },
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clean up expired inventory locks
   */
  static async releaseExpiredLocks(): Promise<number> {
    const now = new Date();
    const result = await prisma.inventoryLock.deleteMany({
      where: {
        expiresAt: { lt: now },
      },
    });
    return result.count;
  }
}
