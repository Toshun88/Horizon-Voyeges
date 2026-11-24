import { NextResponse } from 'next/server';
import { TrainService } from '@/services/train/trainService';
import { getTodayDateString } from '@/lib/utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fromStation = searchParams.get('from') || searchParams.get('fromStation') || 'Dhaka';
    const toStation = searchParams.get('to') || searchParams.get('toStation') || 'Chattogram';
    const journeyDate = searchParams.get('date') || searchParams.get('journeyDate') || getTodayDateString(0);
    const seatClass = searchParams.get('class') || searchParams.get('seatClass') || undefined;

    const trains = await TrainService.searchTrains({
      fromStation,
      toStation,
      journeyDate,
      seatClass,
    });

    return NextResponse.json(
      {
        success: true,
        count: trains.length,
        trains,
        bookingMode: TrainService.getBookingMode(),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
