import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ number: string }> }
) {
  try {
    const { number: trainNumber } = await params;

    const train = await prisma.trainService.findUnique({
      where: { trainNumber },
      include: {
        stoppages: {
          orderBy: { stopSequence: 'asc' },
        },
      },
    });

    if (!train) {
      return NextResponse.json(
        { success: false, error: `Train ${trainNumber} not found.` },
        { status: 404 }
      );
    }

    // Fetch compositions and layout details
    const compositions = await prisma.trainCoachComposition.findMany({
      where: { trainNumber },
      orderBy: { position: 'asc' },
    });

    // Fetch active disruptions
    const disruptions = await prisma.trainDisruption.findMany({
      where: {
        isActive: true,
        OR: [
          { trainNumber: train.trainNumber },
          { trainNumber: null },
        ],
      },
    });

    // Calculate travel duration
    const depParts = train.departureTime.split(':').map(Number);
    const arrParts = train.arrivalTime.split(':').map(Number);
    let depMins = (depParts[0] || 0) * 60 + (depParts[1] || 0);
    let arrMins = (arrParts[0] || 0) * 60 + (arrParts[1] || 0);
    if (arrMins < depMins) arrMins += 24 * 60;
    const durationMinutes = arrMins - depMins;

    return NextResponse.json(
      {
        success: true,
        train: {
          id: train.id,
          trainNumber: train.trainNumber,
          pairedTrainNumber: train.pairedTrainNumber,
          name: train.name,
          nameBn: train.nameBn,
          trainType: train.trainType,
          zone: train.zone,
          operatorUnit: train.operatorUnit,
          originStation: train.originStation,
          originStationBn: train.originStationBn,
          destStation: train.destStation,
          destStationBn: train.destStationBn,
          departureTime: train.departureTime,
          arrivalTime: train.arrivalTime,
          durationMinutes,
          totalDistanceKm: train.totalDistanceKm,
          offDay: train.offDay,
          daysRun: JSON.parse(train.daysRunJson || '[]'),
          status: train.status,
          verifiedBy: train.verifiedBy,
          lastVerifiedAt: train.lastVerifiedAt,
          stoppages: train.stoppages.map((st) => ({
            sequence: st.stopSequence,
            stationCode: st.stationCode,
            stationName: st.stationName,
            stationNameBn: st.stationNameBn,
            arrivalTime: st.arrivalTime,
            departureTime: st.departureTime,
            haltMinutes: st.haltMinutes,
            dayOffset: st.dayOffset,
            distanceFromOriginKm: st.distanceFromOriginKm,
            platformNumber: st.platformNumber,
            allowBoarding: st.allowBoarding,
            allowDeboarding: st.allowDeboarding,
          })),
          rakeCompositions: compositions.map((c) => ({
            coachCode: c.coachCode,
            classCode: c.classCode,
            layoutCode: c.layoutCode,
            position: c.position,
            seatCount: c.seatCount,
            runsFullRoute: c.runsFullRoute,
          })),
          activeDisruptions: disruptions.map((d) => ({
            id: d.id,
            title: d.title,
            titleBn: d.titleBn,
            description: d.description,
            severity: d.severity,
            disruptionType: d.disruptionType,
            delayMinutes: d.delayMinutes,
          })),
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
