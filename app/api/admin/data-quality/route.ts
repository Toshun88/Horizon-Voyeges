import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export interface DataQualityIssue {
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  category: string;
  entity: string;
  id: string;
  description: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getServerConfig();
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin passcode' }, { status: 401 });
    }

    const issues: DataQualityIssue[] = [];

    // 1. Hotels without rooms
    const hotels = await prisma.hotel.findMany({
      include: { rooms: true },
    });
    for (const h of hotels) {
      if (h.rooms.length === 0) {
        issues.push({
          severity: 'HIGH',
          category: 'INVENTORY_COMPLETENESS',
          entity: 'Hotel',
          id: h.id,
          description: `Hotel "${h.name}" (${h.slug}) has 0 room categories configured.`,
        });
      }
      if (h.startingPrice <= 0) {
        issues.push({
          severity: 'HIGH',
          category: 'PRICE_ANOMALY',
          entity: 'Hotel',
          id: h.id,
          description: `Hotel "${h.name}" has invalid startingPrice: ${h.startingPrice} BDT.`,
        });
      }
    }

    // 2. Transport Routes with 0 or negative fare
    const routes = await prisma.transportRoute.findMany({
      include: { operator: true },
    });
    for (const r of routes) {
      if (r.fareBDT <= 0) {
        issues.push({
          severity: 'HIGH',
          category: 'PRICE_ANOMALY',
          entity: 'TransportRoute',
          id: r.id,
          description: `Route "${r.fromCity} -> ${r.toCity}" (${r.operator.name}) has zero or negative fare: ${r.fareBDT} BDT.`,
        });
      }
    }

    // 3. Stale inventory records (>30 days old)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const staleHotels = hotels.filter((h) => h.lastUpdatedAt < thirtyDaysAgo);
    for (const sh of staleHotels) {
      issues.push({
        severity: 'LOW',
        category: 'STALENESS',
        entity: 'Hotel',
        id: sh.id,
        description: `Property "${sh.name}" has not been refreshed in > 30 days.`,
      });
    }

    // 4. Missing terminal coordinates
    const terminals = await prisma.transportTerminal.findMany();
    for (const term of terminals) {
      if (term.lat === null || term.lng === null) {
        issues.push({
          severity: 'MEDIUM',
          category: 'GEOGRAPHY_MISSING',
          entity: 'TransportTerminal',
          id: term.id,
          description: `Terminal "${term.name}" in ${term.city} lacks GPS latitude/longitude.`,
        });
      }
    }

    // 5. Packages with zero price
    const packages = await prisma.package.findMany();
    for (const pkg of packages) {
      if (pkg.pricePerPerson <= 0) {
        issues.push({
          severity: 'HIGH',
          category: 'PRICE_ANOMALY',
          entity: 'Package',
          id: pkg.id,
          description: `Tour package "${pkg.title}" has invalid price: ${pkg.pricePerPerson} BDT.`,
        });
      }
    }

    // 6. Summary metrics
    const totalRecordsAudited = hotels.length + routes.length + terminals.length + packages.length;
    const highSeverityCount = issues.filter((i) => i.severity === 'HIGH').length;
    const mediumSeverityCount = issues.filter((i) => i.severity === 'MEDIUM').length;
    const lowSeverityCount = issues.filter((i) => i.severity === 'LOW').length;

    // Health Score calculation (100 minus deductions)
    let healthScore = 100 - highSeverityCount * 15 - mediumSeverityCount * 5 - lowSeverityCount * 2;
    healthScore = Math.max(0, Math.min(100, healthScore));

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      healthScore,
      summary: {
        totalRecordsAudited,
        totalIssuesFound: issues.length,
        highSeverityCount,
        mediumSeverityCount,
        lowSeverityCount,
      },
      counts: {
        hotelsCount: hotels.length,
        routesCount: routes.length,
        terminalsCount: terminals.length,
        packagesCount: packages.length,
      },
      issues,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
