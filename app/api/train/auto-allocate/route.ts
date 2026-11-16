import { NextResponse } from 'next/server';
import { TrainInventoryEngine } from '@/services/train/trainInventoryEngine';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard
    const { errorResponse } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const {
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
      passengerCount = 1,
      preferWindow = false,
      preferredCoach,
    } = body;

    if (!trainNumber || !journeyDate || !fromStationCode || !toStationCode || !classCode) {
      return NextResponse.json(
        { success: false, error: 'Missing required auto-allocation parameters.' },
        { status: 400 }
      );
    }

    const allocation = await TrainInventoryEngine.autoAllocateSeats({
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
      passengerCount: Number(passengerCount),
      preferWindow: !!preferWindow,
      preferredCoach,
    });

    return NextResponse.json({
      success: true,
      ...allocation,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
