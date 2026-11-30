/**
 * services/train/trainInventoryEngine.ts
 * High-performance, concurrency-safe segment-based seat inventory and allocation engine for Bangladesh Railway.
 * Supports intermediate boarding/deboarding, intermediate resale, group adjacency, and 10-minute hold sessions.
 */

import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export interface SegmentInfo {
  startIndex: number;
  endIndex: number;
  segmentBitmask: number;
  stoppages: Array<{
    sequence: number;
    stationCode: string;
    stationName: string;
    arrivalTime: string;
    departureTime: string;
    dayOffset: number;
  }>;
}

export interface SeatAvailabilityItem {
  seatNumber: string;
  row: number;
  col: number;
  seatType: string; // "WINDOW", "AISLE", "MIDDLE", "BERTH_LOWER", "BERTH_UPPER"
  isAccessible: boolean;
  isLadies: boolean;
  isAvailable: boolean;
  occupancyStatus: 'AVAILABLE' | 'HELD' | 'BOOKED';
  occupiedBitmask: number;
  canBookForJourney: boolean;
}

export interface CoachAvailability {
  coachCode: string;
  classCode: string;
  layoutCode: string;
  position: number;
  totalSeats: number;
  availableSeatsCount: number;
  seats: SeatAvailabilityItem[];
}

export interface HoldSeatsParams {
  trainNumber: string;
  journeyDate: string; // "YYYY-MM-DD"
  fromStationCode: string;
  toStationCode: string;
  classCode: string;
  seats: Array<{ coachCode: string; seatNumber: string }>;
  holdSessionId?: string;
  userIp?: string;
}

export interface AutoAllocateParams {
  trainNumber: string;
  journeyDate: string; // "YYYY-MM-DD"
  fromStationCode: string;
  toStationCode: string;
  classCode: string;
  passengerCount: number;
  preferredCoach?: string;
  preferWindow?: boolean;
}

export class TrainInventoryEngine {
  /**
   * Helper: Calculates segment bitmask for journey between two stations on a train route.
   * If route has N stops [S0, S1, S2, ... Sn-1], there are N-1 consecutive segments [0..N-2].
   * Bit k (1 << k) represents the segment between stop k and stop k+1.
   * A trip from stop A to stop B occupies bits A through B-1.
   */
  static computeJourneyBitmask(
    allStoppages: Array<{ stopSequence: number; stationCode: string }>,
    fromCode: string,
    toCode: string
  ): { fromIndex: number; toIndex: number; segmentBitmask: number } {
    const sorted = [...allStoppages].sort((a, b) => a.stopSequence - b.stopSequence);
    const fromIdx = sorted.findIndex((s) => s.stationCode.toUpperCase() === fromCode.toUpperCase());
    const toIdx = sorted.findIndex((s) => s.stationCode.toUpperCase() === toCode.toUpperCase());

    if (fromIdx === -1 || toIdx === -1) {
      throw new Error(`Station codes ${fromCode} or ${toCode} not found on this train route.`);
    }

    if (fromIdx >= toIdx) {
      throw new Error(`Departure station (${fromCode}) must precede arrival station (${toCode}) in route sequence.`);
    }

    let mask = 0;
    for (let i = fromIdx; i < toIdx; i++) {
      mask |= 1 << i;
    }

    return { fromIndex: fromIdx, toIndex: toIdx, segmentBitmask: mask };
  }

  /**
   * Finds or initialises a TrainRun for the specific journey date.
   * Takes a snapshot of the coach compositions and establishes total physical capacity.
   */
  static async getOrCreateTrainRun(trainNumber: string, journeyDate: string) {
    let run = await prisma.trainRun.findUnique({
      where: {
        trainNumber_journeyDate: {
          trainNumber,
          journeyDate,
        },
      },
    });

    if (!run) {
      const train = await prisma.trainService.findUnique({
        where: { trainNumber },
        include: {
          stoppages: { orderBy: { stopSequence: 'asc' } },
        },
      });

      if (!train) {
        throw new Error(`Train ${trainNumber} is not registered in the system.`);
      }

      const compositions = await prisma.trainCoachComposition.findMany({
        where: { trainNumber },
        orderBy: { position: 'asc' },
      });

      const totalCap = compositions.reduce((sum, c) => sum + c.seatCount, 0);

      run = await prisma.trainRun.create({
        data: {
          trainNumber,
          journeyDate,
          status: 'SCHEDULED',
          totalCapacity: totalCap || 400,
          bookedCount: 0,
          compositionSnapshotJson: JSON.stringify(compositions),
        },
      });
    }

    return run;
  }

  /**
   * Cleans up expired 10-minute seat holds.
   */
  static async purgeExpiredHolds(): Promise<number> {
    const now = new Date();
    const result = await prisma.trainSeatOccupancy.deleteMany({
      where: {
        status: 'HELD',
        holdExpiresAt: { lt: now },
      },
    });
    return result.count;
  }

  /**
   * Get full multi-coach seat map with segment availability for a specific train run and station pair.
   */
  static async getSegmentAvailability(params: {
    trainNumber: string;
    journeyDate: string;
    fromStationCode: string;
    toStationCode: string;
    classCode?: string;
  }): Promise<{
    runId: string;
    trainNumber: string;
    journeyDate: string;
    segmentBitmask: number;
    fromIndex: number;
    toIndex: number;
    coaches: CoachAvailability[];
  }> {
    const { trainNumber, journeyDate, fromStationCode, toStationCode, classCode } = params;

    // Purge expired holds first
    await this.purgeExpiredHolds();

    const run = await this.getOrCreateTrainRun(trainNumber, journeyDate);

    // Fetch train stoppages
    const train = await prisma.trainService.findUnique({
      where: { trainNumber },
      include: {
        stoppages: { orderBy: { stopSequence: 'asc' } },
      },
    });

    if (!train) {
      throw new Error(`Train ${trainNumber} not found.`);
    }

    const { fromIndex, toIndex, segmentBitmask } = this.computeJourneyBitmask(
      train.stoppages,
      fromStationCode,
      toStationCode
    );

    // Fetch active compositions
    const compositions = await prisma.trainCoachComposition.findMany({
      where: {
        trainNumber,
        ...(classCode && classCode !== 'ALL' ? { classCode } : {}),
      },
      orderBy: { position: 'asc' },
    });

    // Fetch layout templates
    const layoutCodes = Array.from(new Set(compositions.map((c) => c.layoutCode)));
    const layouts = await prisma.trainCoachLayout.findMany({
      where: { layoutCode: { in: layoutCodes } },
    });
    const layoutMap = new Map(layouts.map((l) => [l.layoutCode, l]));

    // Fetch all active occupancies for this run
    const now = new Date();
    const activeOccupancies = await prisma.trainSeatOccupancy.findMany({
      where: {
        runId: run.id,
        OR: [
          { status: 'BOOKED' },
          { status: 'HELD', holdExpiresAt: { gt: now } },
        ],
      },
    });

    // Group occupancies by coach and seat
    const seatOccupancyMap = new Map<string, { bitmask: number; status: 'HELD' | 'BOOKED' }>();
    for (const occ of activeOccupancies) {
      const key = `${occ.coachCode}:${occ.seatNumber}`;
      const existing = seatOccupancyMap.get(key);
      const combinedMask = existing ? existing.bitmask | occ.segmentBitmask : occ.segmentBitmask;
      const finalStatus = occ.status === 'BOOKED' || existing?.status === 'BOOKED' ? 'BOOKED' : 'HELD';
      seatOccupancyMap.set(key, { bitmask: combinedMask, status: finalStatus });
    }

    const coaches: CoachAvailability[] = [];

    for (const comp of compositions) {
      const layout = layoutMap.get(comp.layoutCode);
      const configuredSeats: any[] = layout ? JSON.parse(layout.seatsJson || '[]') : [];

      let availableCount = 0;
      const seatItems: SeatAvailabilityItem[] = [];

      // If layout has seat configurations, map them
      if (configuredSeats.length > 0) {
        for (const s of configuredSeats) {
          const occKey = `${comp.coachCode}:${s.seatNumber}`;
          const occInfo = seatOccupancyMap.get(occKey);
          const occupiedMask = occInfo ? occInfo.bitmask : 0;
          const isOverlapping = (occupiedMask & segmentBitmask) !== 0;
          const canBook = !isOverlapping;

          if (canBook) availableCount++;

          seatItems.push({
            seatNumber: s.seatNumber,
            row: s.row,
            col: s.col,
            seatType: s.seatType || 'SEAT',
            isAccessible: !!s.isAccessible,
            isLadies: !!s.isLadies,
            isAvailable: canBook,
            occupancyStatus: occInfo ? occInfo.status : 'AVAILABLE',
            occupiedBitmask: occupiedMask,
            canBookForJourney: canBook,
          });
        }
      } else {
        // Fallback: generate sequential seats based on comp.seatCount
        for (let i = 1; i <= comp.seatCount; i++) {
          const seatNum = `${i}`;
          const occKey = `${comp.coachCode}:${seatNum}`;
          const occInfo = seatOccupancyMap.get(occKey);
          const occupiedMask = occInfo ? occInfo.bitmask : 0;
          const isOverlapping = (occupiedMask & segmentBitmask) !== 0;
          const canBook = !isOverlapping;

          if (canBook) availableCount++;

          seatItems.push({
            seatNumber: seatNum,
            row: Math.ceil(i / 4),
            col: ((i - 1) % 4) + 1,
            seatType: (i % 4 === 1 || i % 4 === 0) ? 'WINDOW' : 'AISLE',
            isAccessible: false,
            isLadies: false,
            isAvailable: canBook,
            occupancyStatus: occInfo ? occInfo.status : 'AVAILABLE',
            occupiedBitmask: occupiedMask,
            canBookForJourney: canBook,
          });
        }
      }

      coaches.push({
        coachCode: comp.coachCode,
        classCode: comp.classCode,
        layoutCode: comp.layoutCode,
        position: comp.position,
        totalSeats: comp.seatCount,
        availableSeatsCount: availableCount,
        seats: seatItems,
      });
    }

    return {
      runId: run.id,
      trainNumber,
      journeyDate,
      segmentBitmask,
      fromIndex,
      toIndex,
      coaches,
    };
  }

  /**
   * Concurrency-safe atomic seat holding for 10 minutes.
   * Guarantees zero double-booking across overlapping segments.
   */
  static async holdSeats(params: HoldSeatsParams): Promise<{
    success: boolean;
    holdSessionId: string;
    expiresAt: string;
    heldSeats: Array<{ coachCode: string; seatNumber: string; classCode: string }>;
  }> {
    const callerSessionId = params.holdSessionId;
    const {
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
      seats,
      holdSessionId = crypto.randomUUID(),
      userIp,
    } = params;

    if (!seats || seats.length === 0) {
      throw new Error('At least one seat must be selected to place a hold.');
    }

    if (seats.length > 4) {
      throw new Error('Bangladesh Railway limits seat reservations to a maximum of 4 tickets per session.');
    }

    // Clean up expired holds
    await this.purgeExpiredHolds();

    const run = await this.getOrCreateTrainRun(trainNumber, journeyDate);

    const train = await prisma.trainService.findUnique({
      where: { trainNumber },
      include: {
        stoppages: { orderBy: { stopSequence: 'asc' } },
      },
    });

    if (!train) {
      throw new Error(`Train ${trainNumber} not found.`);
    }

    const { fromIndex, toIndex, segmentBitmask } = this.computeJourneyBitmask(
      train.stoppages,
      fromStationCode,
      toStationCode
    );

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Execute atomic validation and hold insertion in an interactive transaction
    return await prisma.$transaction(async (tx) => {
      const now = new Date();

      // Check current active occupancies for the requested seats (excluding caller's own active hold session)
      for (const reqSeat of seats) {
        const existingOccupancies = await tx.trainSeatOccupancy.findMany({
          where: {
            runId: run.id,
            coachCode: reqSeat.coachCode,
            seatNumber: reqSeat.seatNumber,
            OR: [
              { status: 'BOOKED' },
              { status: 'HELD', holdExpiresAt: { gt: now } },
            ],
          },
        });

        const blockingOccupancies = existingOccupancies.filter(
          (occ) => !(callerSessionId && occ.status === 'HELD' && occ.holdSessionId === callerSessionId)
        );

        // Compute cumulative occupied bitmask from other bookings/holds for this physical seat
        const cumulativeMask = blockingOccupancies.reduce(
          (acc, occ) => acc | occ.segmentBitmask,
          0
        );

        if ((cumulativeMask & segmentBitmask) !== 0) {
          throw new Error(
            `Seat ${reqSeat.coachCode}-${reqSeat.seatNumber} is no longer available for segment [${fromStationCode} → ${toStationCode}]. Please select another seat.`
          );
        }
      }

      // Replace previous HELD rows for this caller session so deselected seats release immediately
      if (callerSessionId) {
        await tx.trainSeatOccupancy.deleteMany({
          where: {
            holdSessionId: callerSessionId,
            status: 'HELD',
          },
        });
      }

      // If all requested seats are free for this journey segment, insert HELD records
      const heldSeats: Array<{ coachCode: string; seatNumber: string; classCode: string }> = [];

      for (const reqSeat of seats) {
        await tx.trainSeatOccupancy.create({
          data: {
            runId: run.id,
            trainNumber,
            coachCode: reqSeat.coachCode,
            seatNumber: reqSeat.seatNumber,
            fromStopSeq: fromIndex,
            toStopSeq: toIndex,
            segmentBitmask,
            status: 'HELD',
            holdSessionId,
            holdExpiresAt: expiresAt,
          },
        });

        heldSeats.push({
          coachCode: reqSeat.coachCode,
          seatNumber: reqSeat.seatNumber,
          classCode,
        });
      }

      return {
        success: true,
        holdSessionId,
        expiresAt: expiresAt.toISOString(),
        heldSeats,
      };
    });
  }

  /**
   * Auto-allocation algorithm with group adjacency and best-fit segment preservation.
   * Keeps parties together in the same coach and adjacent seats, while packing fragmented segments.
   */
  static async autoAllocateSeats(params: AutoAllocateParams): Promise<{
    holdSessionId: string;
    expiresAt: string;
    allocatedSeats: Array<{ coachCode: string; seatNumber: string; classCode: string }>;
  }> {
    const {
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
      passengerCount,
      preferredCoach,
      preferWindow,
    } = params;

    if (passengerCount < 1 || passengerCount > 4) {
      throw new Error('Auto-allocation supports between 1 and 4 passengers per booking.');
    }

    const availability = await this.getSegmentAvailability({
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
    });

    const targetCoaches = availability.coaches
      .filter((c) => !preferredCoach || c.coachCode === preferredCoach)
      .sort((a, b) => {
        // Prioritize preferred coach, then coaches with enough seats to fit the entire group
        if (preferredCoach && a.coachCode === preferredCoach) return -1;
        if (preferredCoach && b.coachCode === preferredCoach) return 1;
        const aCanFit = a.availableSeatsCount >= passengerCount ? 1 : 0;
        const bCanFit = b.availableSeatsCount >= passengerCount ? 1 : 0;
        return bCanFit - aCanFit;
      });

    let selectedSeats: Array<{ coachCode: string; seatNumber: string }> = [];

    // Search for best adjacent grouping within a single coach
    for (const coach of targetCoaches) {
      const availSeats = coach.seats.filter((s) => s.canBookForJourney);
      if (availSeats.length < passengerCount) continue;

      // Group available seats by row
      const seatsByRow = new Map<number, SeatAvailabilityItem[]>();
      for (const s of availSeats) {
        if (!seatsByRow.has(s.row)) seatsByRow.set(s.row, []);
        seatsByRow.get(s.row)!.push(s);
      }

      // 1. Try to find seats in the same row
      for (const [, rowSeats] of seatsByRow.entries()) {
        if (rowSeats.length >= passengerCount) {
          // Sort by column for adjacency
          rowSeats.sort((a, b) => a.col - b.col);

          // Find consecutive columns
          for (let i = 0; i <= rowSeats.length - passengerCount; i++) {
            const candidateWindow = rowSeats.slice(i, i + passengerCount);
            const isContiguous = candidateWindow.every(
              (s, idx) => idx === 0 || s.col === candidateWindow[idx - 1].col + 1
            );

            if (isContiguous || passengerCount === 1) {
              selectedSeats = candidateWindow.map((s) => ({
                coachCode: coach.coachCode,
                seatNumber: s.seatNumber,
              }));
              break;
            }
          }

          if (selectedSeats.length > 0) break;
        }
      }

      // 2. If no contiguous seats in same row, pick seats in adjacent rows in same coach
      if (selectedSeats.length === 0 && availSeats.length >= passengerCount) {
        // Sort available seats: best-fit segment preservation (seats already partially used get priority)
        availSeats.sort((a, b) => {
          if (preferWindow) {
            const aWin = a.seatType === 'WINDOW' ? 1 : 0;
            const bWin = b.seatType === 'WINDOW' ? 1 : 0;
            if (aWin !== bWin) return bWin - aWin;
          }
          // Best-fit: seat that already has partial occupancy minimizes waste
          const aUsed = a.occupiedBitmask !== 0 ? 1 : 0;
          const bUsed = b.occupiedBitmask !== 0 ? 1 : 0;
          if (aUsed !== bUsed) return bUsed - aUsed;
          return a.row - b.row;
        });

        selectedSeats = availSeats.slice(0, passengerCount).map((s) => ({
          coachCode: coach.coachCode,
          seatNumber: s.seatNumber,
        }));
        break;
      }

      if (selectedSeats.length > 0) break;
    }

    if (selectedSeats.length < passengerCount) {
      throw new Error(
        `Unable to allocate ${passengerCount} contiguous seats for class ${classCode} on this segment. Please select individual seats manually.`
      );
    }

    // Place the atomic 10-minute hold on the selected seats
    const holdResult = await this.holdSeats({
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
      seats: selectedSeats,
    });

    return {
      holdSessionId: holdResult.holdSessionId,
      expiresAt: holdResult.expiresAt,
      allocatedSeats: holdResult.heldSeats,
    };
  }

  /**
   * Confirms a held session into permanent BOOKED status with ticket and passenger details.
   */
  static async confirmBooking(params: {
    holdSessionId: string;
    bookingRef: string;
    passengers: Array<{
      name: string;
      nidNumber: string;
      seatNumber: string;
      coachCode: string;
      passengerType?: string;
    }>;
  }) {
    const { holdSessionId, bookingRef, passengers } = params;

    const heldRecords = await prisma.trainSeatOccupancy.findMany({
      where: {
        holdSessionId,
        status: 'HELD',
      },
    });

    if (heldRecords.length === 0) {
      throw new Error(`No active held seats found for session ${holdSessionId} or hold has expired.`);
    }

    const passengerMap = new Map(
      passengers.map((p) => [`${p.coachCode}:${p.seatNumber}`, p])
    );

    await prisma.$transaction(async (tx) => {
      for (const occ of heldRecords) {
        const pass = passengerMap.get(`${occ.coachCode}:${occ.seatNumber}`) || passengers[0];
        await tx.trainSeatOccupancy.update({
          where: { id: occ.id },
          data: {
            status: 'BOOKED',
            bookingId: bookingRef,
            passengerName: pass?.name || 'Verified Traveler',
            passengerNid: pass?.nidNumber || 'VERIFIED_NID',
            holdExpiresAt: null,
          },
        });
      }

      // Increment booked count on TrainRun
      await tx.trainRun.update({
        where: { id: heldRecords[0].runId },
        data: {
          bookedCount: {
            increment: heldRecords.length,
          },
        },
      });
    });

    return {
      success: true,
      bookingRef,
      confirmedCount: heldRecords.length,
    };
  }

  /**
   * Release or cancel a held session.
   */
  static async releaseHold(holdSessionId: string): Promise<boolean> {
    const deleted = await prisma.trainSeatOccupancy.deleteMany({
      where: {
        holdSessionId,
        status: 'HELD',
      },
    });
    return deleted.count > 0;
  }

  /**
   * Generates a 2D segment occupancy heatmap for admin monitoring of a specific TrainRun.
   * Visualizes the load factor (%) on each individual inter-station route segment.
   */
  static async getTrainRunOccupancyHeatmap(runId: string) {
    let run = await prisma.trainRun.findUnique({
      where: { id: runId },
    });

    if (!run && runId.startsWith('RUN-')) {
      const parts = runId.split('-');
      if (parts.length >= 4) {
        const trainNumber = parts[1];
        const journeyDate = parts.slice(2).join('-');
        run = await prisma.trainRun.findUnique({
          where: {
            trainNumber_journeyDate: {
              trainNumber,
              journeyDate,
            },
          },
        });
      }
    }

    if (!run) throw new Error(`TrainRun ${runId} not found.`);

    const train = await prisma.trainService.findUnique({
      where: { trainNumber: run.trainNumber },
      include: { stoppages: { orderBy: { stopSequence: 'asc' } } },
    });

    if (!train) throw new Error(`Train ${run.trainNumber} not found.`);

    const stops = train.stoppages;
    const segmentCount = stops.length - 1;

    // Fetch all active occupancies
    const occupancies = await prisma.trainSeatOccupancy.findMany({
      where: {
        runId: run.id,
        status: 'BOOKED',
      },
    });

    // Calculate load per segment
    const segmentStats = [];
    for (let i = 0; i < segmentCount; i++) {
      const bitmask = 1 << i;
      const bookedOnSegment = occupancies.filter((occ) => (occ.segmentBitmask & bitmask) !== 0).length;
      const loadPercent = run.totalCapacity > 0 ? Math.round((bookedOnSegment / run.totalCapacity) * 100) : 0;

      segmentStats.push({
        segmentIndex: i,
        fromStation: stops[i].stationName,
        fromCode: stops[i].stationCode,
        toStation: stops[i + 1].stationName,
        toCode: stops[i + 1].stationCode,
        departureTime: stops[i].departureTime,
        arrivalTime: stops[i + 1].arrivalTime,
        bookedCount: bookedOnSegment,
        totalCapacity: run.totalCapacity,
        loadFactorPercent: loadPercent,
      });
    }

    return {
      runId: run.id,
      trainNumber: run.trainNumber,
      trainName: train.name,
      journeyDate: run.journeyDate,
      totalCapacity: run.totalCapacity,
      totalBookings: run.bookedCount,
      segmentStats,
    };
  }
}
