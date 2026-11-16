import { NextResponse } from 'next/server';
import { TrainInventoryEngine } from '@/services/train/trainInventoryEngine';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard
    const { user, errorResponse } = await getAuthenticatedUserOr401(request);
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
      seats,
      holdSessionId,
    } = body;

    if (!trainNumber || !journeyDate || !fromStationCode || !toStationCode || !classCode || !seats) {
      return NextResponse.json(
        { success: false, error: 'Missing required reservation fields.' },
        { status: 400 }
      );
    }

    const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1';

    const holdResult = await TrainInventoryEngine.holdSeats({
      trainNumber,
      journeyDate,
      fromStationCode,
      toStationCode,
      classCode,
      seats,
      holdSessionId: holdSessionId || user!.id,
      userIp: clientIp,
    });

    return NextResponse.json(holdResult);
  } catch (error: any) {
    const isConflict = error.message?.includes('no longer available') || error.message?.includes('reserved');
    return NextResponse.json(
      { success: false, error: error.message },
      { status: isConflict ? 409 : 400 }
    );
  }
}
