import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all';

    if (type === 'districts') {
      const districts = await prisma.district.findMany({
        include: { upazilas: true, division: true },
        orderBy: { name: 'asc' },
      });
      return NextResponse.json({ success: true, count: districts.length, districts });
    }

    if (type === 'divisions') {
      const divisions = await prisma.division.findMany({
        include: { districts: true },
        orderBy: { name: 'asc' },
      });
      return NextResponse.json({ success: true, count: divisions.length, divisions });
    }

    if (type === 'terminals') {
      const terminals = await prisma.transportTerminal.findMany({
        orderBy: [{ type: 'asc' }, { city: 'asc' }],
      });
      return NextResponse.json({ success: true, count: terminals.length, terminals });
    }

    if (type === 'holidays') {
      const holidays = await prisma.publicHoliday.findMany({
        orderBy: { date: 'asc' },
      });
      return NextResponse.json({ success: true, count: holidays.length, holidays });
    }

    if (type === 'countries') {
      const countries = await prisma.country.findMany({
        orderBy: { name: 'asc' },
      });
      return NextResponse.json({ success: true, count: countries.length, countries });
    }

    const [divisions, terminals, holidays, countries] = await Promise.all([
      prisma.division.findMany({ include: { districts: true } }),
      prisma.transportTerminal.findMany(),
      prisma.publicHoliday.findMany({ orderBy: { date: 'asc' } }),
      prisma.country.findMany({ orderBy: { name: 'asc' } }),
    ]);

    return NextResponse.json({
      success: true,
      divisions,
      terminals,
      holidays,
      countries,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
