import { NextResponse } from 'next/server';
import { BusService } from '@/services/bus/busService';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const seatMap = await BusService.getTripSeatMap(id);

    if (!seatMap) {
      return NextResponse.json({ success: false, message: 'Trip not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, seatMap });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
