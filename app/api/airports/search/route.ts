import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim().toLowerCase();
    const domesticOnly = searchParams.get('domestic') === 'true';

    const config = getServerConfig();
    const allowDemo = config.ALLOW_DEMO_DATA;

    const whereClause: any = {};
    if (domesticOnly) {
      whereClause.isDomestic = true;
    }
    if (!allowDemo) {
      whereClause.source = { not: 'demo' };
    }

    const allAirports = await prisma.airport.findMany({
      where: whereClause,
      orderBy: [{ featured: 'desc' }, { isDomestic: 'desc' }, { city: 'asc' }],
    });

    if (!query) {
      return NextResponse.json({
        success: true,
        count: allAirports.length,
        airports: allAirports.slice(0, 25),
      });
    }

    // Normalized fuzzy match on code, city, name, and aliases
    const cleanQ = query.replace(/['’\s-]/g, '');

    const filtered = allAirports.filter((airport) => {
      const codeMatch = airport.code.toLowerCase().includes(query);
      const icaoMatch = airport.icao?.toLowerCase().includes(query);
      const nameMatch = airport.name.toLowerCase().includes(query);
      const nameBnMatch = airport.nameBn?.includes(query);
      const cityMatch = airport.city.toLowerCase().includes(query);
      const cityBnMatch = airport.cityBn?.includes(query);
      const aliasesMatch = airport.aliases?.toLowerCase().includes(query);

      // Normalized match (handling "Coxs Bazar" vs "Cox's Bazar")
      const normCity = airport.city.toLowerCase().replace(/['’\s-]/g, '');
      const normName = airport.name.toLowerCase().replace(/['’\s-]/g, '');
      const normalizedMatch = normCity.includes(cleanQ) || normName.includes(cleanQ);

      return (
        codeMatch ||
        icaoMatch ||
        nameMatch ||
        nameBnMatch ||
        cityMatch ||
        cityBnMatch ||
        aliasesMatch ||
        normalizedMatch
      );
    });

    return NextResponse.json({
      success: true,
      count: filtered.length,
      airports: filtered,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
