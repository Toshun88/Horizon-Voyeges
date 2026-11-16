import { prisma } from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export interface SeatLockResult {
  success: boolean;
  lockExpiry?: string;
  lockedSeats?: string[];
  message?: string;
}

export interface FareCalculationResult {
  baseFare: number;
  serviceFee: number;
  discount: number;
  totalFare: number;
  currency: string;
}

export interface RefundCalculationResult {
  originalFare: number;
  deductionPercent: number;
  deductionAmount: number;
  refundAmount: number;
  ruleTitle: string;
  sourceUrl: string;
}

export class TransportBookingEngine {
  /**
   * Helper to ensure an on-demand scheduled trip exists in the database.
   */
  static async ensureTripExists(tx: any, tripId: string) {
    let trip = await tx.transportTrip.findUnique({
      where: { id: tripId },
      include: {
        route: { include: { operator: true } },
        seats: true,
      },
    });

    if (trip) return trip;

    if (tripId.startsWith('route-')) {
      const raw = tripId.replace('route-', '');
      const lastDashIdx = raw.lastIndexOf('-');
      const secondLastDashIdx = raw.lastIndexOf('-', lastDashIdx - 1);
      const thirdLastDashIdx = raw.lastIndexOf('-', secondLastDashIdx - 1);
      const datePart = raw.slice(thirdLastDashIdx + 1);
      const routeId = raw.slice(0, thirdLastDashIdx);

      const route = await tx.transportRoute.findUnique({
        where: { id: routeId },
        include: { operator: true },
      });

      if (route) {
        trip = await tx.transportTrip.create({
          data: {
            id: tripId,
            routeId: route.id,
            tripNumber: `TR-${route.fromCity.slice(0, 3)}-${route.toCity.slice(0, 3)}-${datePart.replace(/-/g, '').slice(-4)}`,
            journeyDate: datePart,
            departureTime: route.departureTime,
            arrivalTime: route.arrivalTime,
            fareBDT: route.fareBDT,
            availableSeats: route.totalSeats,
            status: 'SCHEDULED',
          },
          include: {
            route: { include: { operator: true } },
            seats: true,
          },
        });

        // Seed 32 standard seats for this departure layout (Rows A to H, 4 seats each)
        const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        const seatsData = [];
        for (let r = 0; r < 8; r++) {
          const letter = rowLetters[r];
          for (const num of ['1', '2', '3', '4']) {
            const isLadies = (r === 0 || r === 1) && (num === '1' || num === '2');
            seatsData.push({
              tripId: trip.id,
              seatNumber: `${letter}${num}`,
              seatClass: 'Business',
              deckLevel: 'LOWER',
              genderRestriction: isLadies ? 'FEMALE_ONLY' : 'ANY',
              status: 'AVAILABLE',
              fareBDT: route.fareBDT,
            });
          }
        }
        await tx.transportSeat.createMany({ data: seatsData });

        // Reload with created seats
        trip = await tx.transportTrip.findUnique({
          where: { id: tripId },
          include: {
            route: { include: { operator: true } },
            seats: true,
          },
        });
      }
    }

    return trip;
  }

  /**
   * Concurrency-safe seat locking.
   * Uses atomic database transactions to ensure no two users can lock or book the same seat.
   */
  static async lockSeats(params: {
    tripId: string;
    seatNumbers: string[];
    sessionId: string;
    bookingReference?: string;
    gender?: 'MALE' | 'FEMALE';
    mode: 'BUS' | 'LAUNCH' | 'TRAIN';
  }): Promise<SeatLockResult> {
    const { tripId, seatNumbers, sessionId, bookingReference, gender, mode } = params;

    // First purge any expired locks across the system
    await this.releaseExpiredLocks();

    // Fetch applicable rules from TransportRule table
    const rules = await prisma.transportRule.findMany({
      where: {
        category: { in: [mode, 'GLOBAL'] },
      },
    });

    const ruleMap = new Map<string, string>();
    rules.forEach((r) => ruleMap.set(r.ruleKey, r.ruleValue));

    // Handle deselecting all seats
    if (!seatNumbers || seatNumbers.length === 0) {
      try {
        await prisma.$transaction(async (tx) => {
          const heldLocks = await tx.transportSeatLock.findMany({
            where: { tripId, sessionId },
          });
          if (heldLocks.length > 0) {
            const seatsToFree = heldLocks.map((l) => l.seatNumber);
            await tx.transportSeatLock.deleteMany({
              where: { tripId, sessionId },
            });
            await tx.transportSeat.updateMany({
              where: { tripId, seatNumber: { in: seatsToFree }, status: 'LOCKED' },
              data: { status: 'AVAILABLE' },
            });
          }
        });
        return { success: true, message: 'All seats released successfully.' };
      } catch (err: any) {
        console.error('Error releasing all seats:', err);
        return { success: false, message: 'Failed to release seats.' };
      }
    }

    // Enforce max seats rule
    const maxSeatsKey = mode === 'LAUNCH' ? 'LAUNCH_MAX_CABINS_PER_BOOKING' : 'BUS_MAX_SEATS_PER_BOOKING';
    const maxSeatsAllowed = parseInt(ruleMap.get(maxSeatsKey) || '4', 10);
    if (seatNumbers.length > maxSeatsAllowed) {
      return {
        success: false,
        message: `Maximum ${maxSeatsAllowed} seats/cabins can be reserved per booking as per official guidelines.`,
      };
    }

    // Lock duration in minutes
    const lockExpiryMinutes = parseInt(ruleMap.get('BUS_SEAT_LOCK_EXPIRY') || '10', 10);
    const expiresAt = new Date(Date.now() + lockExpiryMinutes * 60 * 1000);

    try {
      // Execute atomic transaction
      return await prisma.$transaction(async (tx) => {
        // 1. Ensure trip exists and is open for booking
        const trip = await this.ensureTripExists(tx, tripId);

        if (!trip || trip.status === 'CANCELLED') {
          return { success: false, message: 'This departure is unavailable or cancelled.' };
        }

        // 2. Release any seats previously locked by this session that are no longer in seatNumbers
        const previousSessionLocks = await tx.transportSeatLock.findMany({
          where: {
            tripId: trip.id,
            sessionId,
            seatNumber: { notIn: seatNumbers },
          },
        });

        if (previousSessionLocks.length > 0) {
          const seatsToFree = previousSessionLocks.map((l) => l.seatNumber);
          await tx.transportSeatLock.deleteMany({
            where: {
              tripId: trip.id,
              sessionId,
              seatNumber: { in: seatsToFree },
            },
          });
          await tx.transportSeat.updateMany({
            where: {
              tripId: trip.id,
              seatNumber: { in: seatsToFree },
              status: 'LOCKED',
            },
            data: { status: 'AVAILABLE' },
          });
        }

        // 3. Query current seat statuses
        const seats = await tx.transportSeat.findMany({
          where: {
            tripId: trip.id,
            seatNumber: { in: seatNumbers },
          },
        });

        // Verify all requested seats exist
        if (seats.length !== seatNumbers.length) {
          return { success: false, message: 'One or more selected seats were not found on this departure layout.' };
        }

        // 4. Check for already BOOKED seats
        const alreadyBooked = seats.filter((s) => s.status === 'BOOKED');
        if (alreadyBooked.length > 0) {
          return {
            success: false,
            message: `Seat(s) ${alreadyBooked.map((s) => s.seatNumber).join(', ')} have already been purchased by another passenger.`,
          };
        }

        // 5. Check for active unexpired locks held by OTHER sessions
        const existingLocks = await tx.transportSeatLock.findMany({
          where: {
            tripId: trip.id,
            seatNumber: { in: seatNumbers },
            expiresAt: { gt: new Date() },
            sessionId: { not: sessionId },
          },
        });

        if (existingLocks.length > 0) {
          return {
            success: false,
            message: `Seat(s) ${existingLocks.map((l) => l.seatNumber).join(', ')} are currently on hold by another customer. Please choose other seats.`,
          };
        }

        // 6. Gender check for ladies-reserved seats if rule is active
        if (ruleMap.get('BUS_LADIES_SEAT_RULE') === 'STRICT') {
          for (const seat of seats) {
            if (seat.genderRestriction === 'FEMALE_ONLY' && gender === 'MALE') {
              return {
                success: false,
                message: `Seat ${seat.seatNumber} is reserved exclusively for female passengers.`,
              };
            }
          }
        }

        // 7. Acquire/Renew locks
        for (const seatNumber of seatNumbers) {
          const lockKey = `TRIP:${trip.id}:SEAT:${seatNumber}`;
          await tx.transportSeatLock.upsert({
            where: { lockKey },
            update: {
              sessionId,
              bookingReference: bookingReference || null,
              expiresAt,
            },
            create: {
              tripId: trip.id,
              seatNumber,
              lockKey,
              sessionId,
              bookingReference: bookingReference || null,
              expiresAt,
            },
          });

          // Update seat status to LOCKED
          await tx.transportSeat.update({
            where: {
              tripId_seatNumber: { tripId: trip.id, seatNumber },
            },
            data: { status: 'LOCKED' },
          });
        }

        return {
          success: true,
          lockExpiry: expiresAt.toISOString(),
          lockedSeats: seatNumbers,
          message: `Seats held exclusively for ${lockExpiryMinutes} minutes.`,
        };
      });
    } catch (err: any) {
      console.error('Error in TransportBookingEngine.lockSeats:', err);
      return { success: false, message: 'Database concurrency conflict while locking seats. Please retry.' };
    }
  }

  /**
   * Releases expired seat locks and resets seat status to AVAILABLE.
   */
  static async releaseExpiredLocks(): Promise<number> {
    const now = new Date();
    try {
      const expiredLocks = await prisma.transportSeatLock.findMany({
        where: { expiresAt: { lt: now } },
      });

      if (expiredLocks.length === 0) return 0;

      await prisma.$transaction(async (tx) => {
        for (const lock of expiredLocks) {
          // Check if seat is already booked before resetting
          const seat = await tx.transportSeat.findUnique({
            where: {
              tripId_seatNumber: { tripId: lock.tripId, seatNumber: lock.seatNumber },
            },
          });

          if (seat && seat.status === 'LOCKED') {
            await tx.transportSeat.update({
              where: {
                tripId_seatNumber: { tripId: lock.tripId, seatNumber: lock.seatNumber },
              },
              data: { status: 'AVAILABLE' },
            });
          }
        }

        // Delete the expired lock records
        await tx.transportSeatLock.deleteMany({
          where: { expiresAt: { lt: now } },
        });
      });

      return expiredLocks.length;
    } catch (err) {
      console.error('Error releasing expired locks:', err);
      return 0;
    }
  }

  /**
   * Calculates pricing and service charges using official rules.
   */
  static async calculateFare(params: {
    baseFarePerSeat: number;
    seatCount: number;
    mode: 'BUS' | 'LAUNCH' | 'TRAIN';
    promoDiscount?: number;
  }): Promise<FareCalculationResult> {
    const { baseFarePerSeat, seatCount, mode, promoDiscount = 0 } = params;

    let serviceFeePerUnit = 30; // Default
    try {
      const feeRule = await prisma.transportRule.findFirst({
        where: {
          ruleKey:
            mode === 'LAUNCH'
              ? 'LAUNCH_SERVICE_FEE'
              : mode === 'TRAIN'
              ? 'TRAIN_ASSISTED_SERVICE_FEE'
              : 'BUS_SERVICE_FEE',
        },
      });
      if (feeRule && feeRule.ruleValue) {
        serviceFeePerUnit = parseInt(feeRule.ruleValue, 10);
      }
    } catch {
      // Fallback
    }

    const baseFare = baseFarePerSeat * seatCount;
    const serviceFee = serviceFeePerUnit * seatCount;
    const discount = Math.min(promoDiscount, baseFare);
    const totalFare = Math.max(0, baseFare + serviceFee - discount);

    return {
      baseFare,
      serviceFee,
      discount,
      totalFare,
      currency: 'BDT',
    };
  }

  /**
   * Calculates official refund amount using the editable TransportRule table schedule.
   */
  static async calculateRefund(params: {
    originalFare: number;
    departureTime: string; // ISO string or "YYYY-MM-DD HH:mm"
    mode: 'BUS' | 'LAUNCH' | 'TRAIN';
  }): Promise<RefundCalculationResult> {
    const { originalFare, departureTime, mode } = params;

    const ruleKey =
      mode === 'TRAIN'
        ? 'TRAIN_REFUND_SCHEDULE'
        : mode === 'LAUNCH'
        ? 'LAUNCH_CABIN_CANCELLATION_HOURS'
        : 'BUS_CANCELLATION_SCHEDULE';

    const rule = await prisma.transportRule.findUnique({
      where: { ruleKey },
    });

    const departureDate = new Date(departureTime);
    const now = new Date();
    const diffHours = (departureDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    let deductionPercent = 100; // Default if missed
    let ruleTitle = rule?.title || 'Cancellation Policy';
    let sourceUrl = rule?.officialSourceUrl || 'https://horizonvoyages.com/terms';

    if (rule && rule.ruleValue) {
      try {
        const schedule: { windowHoursBefore: number; deductionPercent: number }[] = JSON.parse(
          rule.ruleValue
        );
        // Find matching tier
        for (const tier of schedule) {
          if (diffHours >= tier.windowHoursBefore) {
            deductionPercent = tier.deductionPercent;
            break;
          }
        }
      } catch (e) {
        console.error('Failed to parse refund schedule JSON:', e);
      }
    }

    const deductionAmount = Math.round((originalFare * deductionPercent) / 100);
    const refundAmount = Math.max(0, originalFare - deductionAmount);

    return {
      originalFare,
      deductionPercent,
      deductionAmount,
      refundAmount,
      ruleTitle,
      sourceUrl,
    };
  }
}
