import { NextResponse } from 'next/server';
import { TrainService } from '@/services/train/trainService';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard
    const { user, errorResponse } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const result = await TrainService.submitAssistedBooking({
      ...body,
      userId: user!.id,
      contactEmail: body.contactEmail || user!.email,
      contactPhone: body.contactPhone || user!.phone,
    });
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get('requestId');

    if (!requestId) {
      return NextResponse.json({ success: false, message: 'requestId is required' }, { status: 400 });
    }

    const requestRecord = await TrainService.getAssistedRequest(requestId);
    if (!requestRecord) {
      return NextResponse.json({ success: false, message: 'Request not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, request: requestRecord });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
