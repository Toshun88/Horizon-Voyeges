import { NextResponse } from 'next/server';
import { LaunchService } from '@/services/launch/launchService';
import { getTodayDateString } from '@/lib/utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fromCity = searchParams.get('from') || searchParams.get('fromCity') || 'Dhaka';
    const toCity = searchParams.get('to') || searchParams.get('toCity') || 'Barishal';
    const journeyDate = searchParams.get('date') || searchParams.get('journeyDate') || getTodayDateString(0);
    const cabinClass = searchParams.get('cabinClass') || undefined;

    const voyages = await LaunchService.searchLaunches({
      fromCity,
      toCity,
      journeyDate,
      cabinClass,
    });

    return NextResponse.json(
      { success: true, count: voyages.length, voyages },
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
