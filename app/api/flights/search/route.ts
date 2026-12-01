import { NextResponse } from 'next/server';
import { flightProvider } from '@/services';
import { getTodayDateString } from '@/lib/utils';
import { parseMultiCityLegsParam } from '@/lib/transport/flightHelpers';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const legs = parseMultiCityLegsParam(searchParams.get('legs'));
    const tripType = (searchParams.get('tripType') as any) || 'oneWay';
    const from = searchParams.get('from') || legs[0]?.from || 'DAC';
    const to = searchParams.get('to') || legs[legs.length - 1]?.to || 'CXB';
    const departureDate = searchParams.get('departureDate') || legs[0]?.departureDate || getTodayDateString(0);
    const returnDate = searchParams.get('returnDate') || undefined;
    const cabinClass = (searchParams.get('cabinClass') as any) || 'ECONOMY';
    const adults = parseInt(searchParams.get('adults') || '1', 10);
    const children = parseInt(searchParams.get('children') || '0', 10);
    const infants = parseInt(searchParams.get('infants') || '0', 10);

    const flights = await flightProvider.searchFlights({
      from,
      to,
      departureDate,
      returnDate,
      tripType,
      legs: legs.length > 0 ? legs : undefined,
      cabinClass,
      adults,
      children,
      infants,
    });

    return NextResponse.json(
      { success: true, flights },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
