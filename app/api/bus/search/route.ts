import { NextResponse } from 'next/server';
import { BusService } from '@/services/bus/busService';
import { getTodayDateString } from '@/lib/utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fromCity = searchParams.get('from') || searchParams.get('fromCity') || 'Dhaka';
    const toCity = searchParams.get('to') || searchParams.get('toCity') || "Cox's Bazar";
    const journeyDate = searchParams.get('date') || searchParams.get('journeyDate') || getTodayDateString(0);
    const operator = searchParams.get('operator') || undefined;
    const coachType = searchParams.get('coachType') || undefined;

    const trips = await BusService.searchBuses({
      fromCity,
      toCity,
      journeyDate,
      operator,
      coachType,
    });

    return NextResponse.json(
      { success: true, count: trips.length, trips },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
