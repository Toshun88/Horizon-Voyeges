import { NextResponse } from 'next/server';
import { hotelProvider } from '@/services';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const destination = searchParams.get('destination') || "Cox's Bazar";
    const checkIn = searchParams.get('checkIn') || '2026-11-20';
    const checkOut = searchParams.get('checkOut') || '2026-11-22';
    const guests = parseInt(searchParams.get('guests') || '2', 10);
    const rooms = parseInt(searchParams.get('rooms') || '1', 10);

    const hotels = await hotelProvider.searchHotels({
      destination,
      checkIn,
      checkOut,
      guests,
      rooms,
    });

    return NextResponse.json(
      { success: true, hotels },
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
