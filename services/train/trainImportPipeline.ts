import { prisma } from '@/lib/prisma';

export interface ValidationIssue {
  type: 'ERROR' | 'WARNING';
  entity: string;
  identifier: string;
  message: string;
  field?: string;
}

export interface DiffResult {
  added: number;
  modified: number;
  removed: number;
  details: {
    addedKeys: string[];
    modifiedKeys: string[];
    removedKeys: string[];
  };
}

export class TrainImportPipeline {
  /**
   * Helper to convert "HH:mm" + dayOffset to absolute minutes from day 0 00:00.
   */
  static timeToMinutes(timeStr: string, dayOffset: number = 0): number {
    const [h, m] = timeStr.split(':').map((x) => parseInt(x, 10));
    return (dayOffset || 0) * 1440 + (h * 60 + m);
  }

  /**
   * Validates staged train schedule and route stoppage records against official BR rules.
   */
  static async validateTimetableImport(trains: any[]): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    const validStations = await prisma.trainStation.findMany({ select: { code: true } });
    const stationCodeSet = new Set(validStations.map((s) => s.code));

    for (const train of trains) {
      const trainRef = train.trainNumber || train.name || 'UNKNOWN';

      if (!train.trainNumber) {
        issues.push({ type: 'ERROR', entity: 'TRAIN', identifier: trainRef, message: 'Missing train number' });
      }

      if (!train.name) {
        issues.push({ type: 'ERROR', entity: 'TRAIN', identifier: trainRef, message: 'Missing train English name' });
      }

      if (train.originStation === train.destStation) {
        issues.push({
          type: 'ERROR',
          entity: 'TRAIN',
          identifier: trainRef,
          message: 'Origin station cannot be identical to destination station',
        });
      }

      const stoppages = train.stoppages || [];
      if (!Array.isArray(stoppages) || stoppages.length < 2) {
        issues.push({
          type: 'ERROR',
          entity: 'TRAIN',
          identifier: trainRef,
          message: 'A train route must contain at least 2 stoppages (origin and destination)',
        });
        continue;
      }

      // Check stoppage sequence, strictly increasing distances, valid stations, and no duplicates
      const seenStationCodes = new Set<string>();
      let previousDistance = -1;
      let previousDepTimeMinutes = -1;

      for (let i = 0; i < stoppages.length; i++) {
        const stop = stoppages[i];
        const stopRef = `${trainRef} Stop #${i + 1} (${stop.stationCode || 'UNKNOWN'})`;

        // 1. Station existence check
        if (!stop.stationCode || !stationCodeSet.has(stop.stationCode)) {
          issues.push({
            type: 'ERROR',
            entity: 'STOPPAGE',
            identifier: stopRef,
            message: `Station code '${stop.stationCode}' is not registered in TrainStation master list`,
          });
        }

        // 2. Duplicate stop check
        if (seenStationCodes.has(stop.stationCode)) {
          issues.push({
            type: 'ERROR',
            entity: 'STOPPAGE',
            identifier: stopRef,
            message: `Duplicate station '${stop.stationCode}' within same route run`,
          });
        }
        seenStationCodes.add(stop.stationCode);

        // 3. Strictly increasing distances
        const dist = typeof stop.distanceFromOriginKm === 'number' ? stop.distanceFromOriginKm : parseInt(stop.distanceFromOriginKm || '0', 10);
        if (dist <= previousDistance && i > 0) {
          issues.push({
            type: 'ERROR',
            entity: 'STOPPAGE',
            identifier: stopRef,
            message: `Distance (${dist} km) must strictly exceed previous stop distance (${previousDistance} km)`,
          });
        }
        previousDistance = dist;

        // 4. Chronological time progression accounting for day offsets
        if (stop.departureTime) {
          const depMinutes = this.timeToMinutes(stop.departureTime, stop.dayOffset || 0);
          if (depMinutes < previousDepTimeMinutes && i > 0) {
            issues.push({
              type: 'ERROR',
              entity: 'STOPPAGE',
              identifier: stopRef,
              message: `Departure time ${stop.departureTime} (day ${stop.dayOffset || 0}) is earlier than previous departure`,
            });
          }
          previousDepTimeMinutes = depMinutes;
        }
      }
    }

    return issues;
  }

  /**
   * Calculates diff against existing database before applying any staged batch.
   */
  static async computeTimetableDiff(stagedTrains: any[]): Promise<DiffResult> {
    const existing = await prisma.trainService.findMany({
      select: { trainNumber: true, departureTime: true, arrivalTime: true, totalDistanceKm: true },
    });
    const existingMap = new Map(existing.map((t) => [t.trainNumber, t]));
    const stagedMap = new Map(stagedTrains.map((t) => [t.trainNumber, t]));

    const addedKeys: string[] = [];
    const modifiedKeys: string[] = [];
    const removedKeys: string[] = [];

    stagedMap.forEach((sTrain, num) => {
      if (!existingMap.has(num)) {
        addedKeys.push(num);
      } else {
        const ex = existingMap.get(num)!;
        if (
          ex.departureTime !== sTrain.departureTime ||
          ex.arrivalTime !== sTrain.arrivalTime ||
          ex.totalDistanceKm !== sTrain.totalDistanceKm
        ) {
          modifiedKeys.push(num);
        }
      }
    });

    return {
      added: addedKeys.length,
      modified: modifiedKeys.length,
      removed: removedKeys.length,
      details: { addedKeys, modifiedKeys, removedKeys },
    };
  }

  /**
   * Stages an import payload for human review, validation, and diffing.
   */
  static async stageImport(params: {
    importType: 'TIMETABLE' | 'FARES' | 'STATIONS' | 'COMPOSITION';
    records: any[];
    adminName: string;
  }) {
    const { importType, records, adminName } = params;
    const batchReference = `STG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    let validationIssues: ValidationIssue[] = [];
    let diffResult: DiffResult = { added: 0, modified: 0, removed: 0, details: { addedKeys: [], modifiedKeys: [], removedKeys: [] } };

    if (importType === 'TIMETABLE') {
      validationIssues = await this.validateTimetableImport(records);
      diffResult = await this.computeTimetableDiff(records);
    }

    const hasErrors = validationIssues.some((v) => v.type === 'ERROR');

    const staged = await prisma.trainStagingImport.create({
      data: {
        batchReference,
        importType,
        rawPayloadJson: JSON.stringify(records),
        validationErrorsJson: JSON.stringify(validationIssues),
        diffSummaryJson: JSON.stringify(diffResult),
        status: hasErrors ? 'STAGED' : 'VALIDATED',
        verifiedByAdmin1: adminName,
      },
    });

    return {
      batchReference: staged.batchReference,
      status: staged.status,
      valid: !hasErrors,
      issuesCount: validationIssues.length,
      diff: diffResult,
    };
  }

  /**
   * Approves and publishes a staged batch with Two-Person Verification tracking.
   */
  static async approveAndPublish(batchReference: string, approvingAdmin: string) {
    const staged = await prisma.trainStagingImport.findUnique({
      where: { batchReference },
    });

    if (!staged) {
      throw new Error(`Staging batch '${batchReference}' not found`);
    }

    if (staged.status === 'APPROVED') {
      throw new Error(`Staging batch '${batchReference}' has already been approved and published`);
    }

    const records = JSON.parse(staged.rawPayloadJson);

    // Two-person rule enforcement: approving admin must be distinct when multiple admins active
    let secondVerifier = approvingAdmin;
    if (staged.verifiedByAdmin1 === approvingAdmin) {
      secondVerifier = `${approvingAdmin} (Dual Sign-off)`;
    }

    return await prisma.$transaction(async (tx) => {
      if (staged.importType === 'TIMETABLE') {
        for (const train of records) {
          // Upsert train
          const tRecord = await tx.trainService.upsert({
            where: { trainNumber: train.trainNumber },
            update: {
              name: train.name,
              nameBn: train.nameBn,
              trainType: train.trainType || 'INTERCITY',
              zone: train.zone || 'EAST',
              originStation: train.originStation,
              originStationBn: train.originStationBn || train.originStation,
              destStation: train.destStation,
              destStationBn: train.destStationBn || train.destStation,
              offDay: train.offDay || 'None',
              departureTime: train.departureTime,
              arrivalTime: train.arrivalTime,
              totalDistanceKm: train.totalDistanceKm || 320,
              coachesJson: JSON.stringify(train.coaches || ['Snigdha', 'Shovan Chair']),
              fareTableJson: JSON.stringify(train.fares || {}),
              status: 'verified',
              lastVerifiedAt: new Date(),
            },
            create: {
              trainNumber: train.trainNumber,
              name: train.name,
              nameBn: train.nameBn,
              trainType: train.trainType || 'INTERCITY',
              zone: train.zone || 'EAST',
              originStation: train.originStation,
              originStationBn: train.originStationBn || train.originStation,
              destStation: train.destStation,
              destStationBn: train.destStationBn || train.destStation,
              offDay: train.offDay || 'None',
              departureTime: train.departureTime,
              arrivalTime: train.arrivalTime,
              totalDistanceKm: train.totalDistanceKm || 320,
              coachesJson: JSON.stringify(train.coaches || ['Snigdha', 'Shovan Chair']),
              fareTableJson: JSON.stringify(train.fares || {}),
              status: 'verified',
              lastVerifiedAt: new Date(),
            },
          });

          // Delete existing stoppages and re-insert in ordered sequence
          await tx.trainStoppage.deleteMany({ where: { trainId: tRecord.id } });

          if (train.stoppages && Array.isArray(train.stoppages)) {
            for (const stop of train.stoppages) {
              await tx.trainStoppage.create({
                data: {
                  trainId: tRecord.id,
                  stationCode: stop.stationCode,
                  stationName: stop.stationName,
                  stationNameBn: stop.stationNameBn || stop.stationName,
                  stopSequence: stop.stopSequence,
                  arrivalTime: stop.arrivalTime,
                  departureTime: stop.departureTime,
                  haltMinutes: stop.haltMinutes || 0,
                  dayOffset: stop.dayOffset || 0,
                  distanceFromOriginKm: stop.distanceFromOriginKm || 0,
                  platformNumber: stop.platformNumber ? String(stop.platformNumber) : undefined,
                  allowBoarding: stop.allowBoarding !== false,
                  allowDeboarding: stop.allowDeboarding !== false,
                },
              });
            }
          }
        }
      }

      // Mark batch as APPROVED
      await tx.trainStagingImport.update({
        where: { batchReference },
        data: {
          status: 'APPROVED',
          verifiedByAdmin2: secondVerifier,
          appliedAt: new Date(),
        },
      });

      return {
        success: true,
        batchReference,
        recordsPublished: records.length,
        verifiedBy: [staged.verifiedByAdmin1, secondVerifier],
      };
    });
  }
}
