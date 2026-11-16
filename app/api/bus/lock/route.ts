import { NextResponse } from 'next/server';
import { TransportBookingEngine } from '@/services/transport/bookingEngine';
import { getAuthenticatedUserOr401 } from '@/lib/auth/requireUser';

export async function POST(request: Request) {
  try {
    // 1. Server-side Authentication Guard: Only authenticated users may lock inventory
    const { user, errorResponse } = await getAuthenticatedUserOr401(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json();
    const { tripId, seatNumbers = [], bookingReference, gender } = body;

    if (!tripId || !Array.isArray(seatNumbers)) {
      return NextResponse.json(
        { success: false, message: 'Invalid payload: tripId and seatNumbers array are required.' },
        { status: 400 }
      );
    }

    const sid = user!.id;

    const result = await TransportBookingEngine.lockSeats({
      tripId,
      seatNumbers,
      sessionId: sid,
      bookingReference,
      gender,
      mode: 'BUS',
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 409 });
    }

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
