import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TrainInventoryEngine } from '@/services/train/trainInventoryEngine';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ runId: string }> }
) {
  try {
    const { runId } = await params;
    const { searchParams } = new URL(request.url);

    const fromStation = searchParams.get('from');
    const toStation = searchParams.get('to');
    const classCode = searchParams.get('class') || undefined;

    if (!fromStation || !toStation) {
      return NextResponse.json(
        { success: false, error: 'Both from and to query parameters are required.' },
        { status: 400 }
      );
    }

    let run = await prisma.trainRun.findUnique({
      where: { id: runId },
    });

    if (!run && runId.startsWith('RUN-')) {
      const parts = runId.split('-');
      if (parts.length >= 4) {
        const trainNumber = parts[1];
        const journeyDate = parts.slice(2).join('-');
        run = await TrainInventoryEngine.getOrCreateTrainRun(trainNumber, journeyDate);
      }
    }

    if (!run) {
      // Fallback: check query parameters trainNumber and journeyDate
      const qTrainNumber = searchParams.get('trainNumber');
      const qJourneyDate = searchParams.get('journeyDate') || searchParams.get('date');
      if (qTrainNumber && qJourneyDate) {
        run = await TrainInventoryEngine.getOrCreateTrainRun(qTrainNumber, qJourneyDate);
      }
    }

    if (!run) {
      return NextResponse.json(
        { success: false, error: `TrainRun with ID ${runId} not found.` },
        { status: 404 }
      );
    }

    const result = await TrainInventoryEngine.getSegmentAvailability({
      trainNumber: run.trainNumber,
      journeyDate: run.journeyDate,
      fromStationCode: fromStation,
      toStationCode: toStation,
      classCode,
    });

    return NextResponse.json(
      {
        success: true,
        ...result,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
