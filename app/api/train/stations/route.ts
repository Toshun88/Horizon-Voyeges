import { NextResponse } from 'next/server';
import { TrainService } from '@/services/train/trainService';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || undefined;

    const stations = await TrainService.getStations(query);

    return NextResponse.json(
      { success: true, count: stations.length, stations },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
