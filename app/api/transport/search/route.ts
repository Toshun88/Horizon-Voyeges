import { NextResponse } from 'next/server';
import { busProvider, launchProvider } from '@/services';
import { getTodayDateString } from '@/lib/utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || searchParams.get('type') || 'bus';
    const fromCity = searchParams.get('fromCity') || searchParams.get('from') || 'Dhaka';
    const toCity = searchParams.get('toCity') || searchParams.get('to') || (mode === 'launch' ? 'Barishal' : "Cox's Bazar");
    const journeyDate = searchParams.get('journeyDate') || searchParams.get('date') || getTodayDateString(0);

    const vehicleType = (mode === 'launch' ? 'launch' : 'bus') as 'bus' | 'launch';
    let trips = [];
    if (vehicleType === 'launch') {
      trips = await launchProvider.searchLaunches({ vehicleType: 'launch', fromCity, toCity, journeyDate });
    } else {
      trips = await busProvider.searchBuses({ vehicleType: 'bus', fromCity, toCity, journeyDate });
    }

    return NextResponse.json(
      { success: true, trips },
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
