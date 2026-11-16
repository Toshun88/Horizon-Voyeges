import { NextResponse } from 'next/server';
import { TrainInventoryEngine } from '@/services/train/trainInventoryEngine';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { holdSessionId } = body;

    if (!holdSessionId) {
      return NextResponse.json(
        { success: false, error: 'holdSessionId is required.' },
        { status: 400 }
      );
    }

    const released = await TrainInventoryEngine.releaseHold(holdSessionId);

    return NextResponse.json({
      success: true,
      released,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
