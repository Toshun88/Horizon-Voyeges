import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getServerConfig();
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');
    const entityType = searchParams.get('entityType') || 'hotels';

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin passcode' }, { status: 401 });
    }

    let csvContent = '';
    let filename = `${entityType}-export-${new Date().toISOString().slice(0, 10)}.csv`;

    if (entityType === 'hotels') {
      const hotels = await prisma.hotel.findMany({
        orderBy: { name: 'asc' },
      });
      csvContent = 'name,city,location,starRating,guestRating,startingPrice,source,lastVerifiedAt\n';
      csvContent += hotels
        .map((h) =>
          `"${h.name}","${h.city}","${h.location}",${h.starRating},${h.guestRating},${h.startingPrice},"${h.source}","${h.lastVerifiedAt.toISOString()}"`
        )
        .join('\n');
    } else if (entityType === 'operators') {
      const operators = await prisma.transportOperator.findMany({
        orderBy: { name: 'asc' },
      });
      csvContent = 'name,vehicleType,phone,licenseNumber,contactPerson,contractStatus,source\n';
      csvContent += operators
        .map((op) =>
          `"${op.name}","${op.vehicleType}","${op.phone || ''}","${op.licenseNumber || ''}","${op.contactPerson || ''}","${op.contractStatus}","${op.source}"`
        )
        .join('\n');
    } else if (entityType === 'routes') {
      const routes = await prisma.transportRoute.findMany({
        include: { operator: true },
        orderBy: { fromCity: 'asc' },
      });
      csvContent = 'operatorName,vehicleType,fromCity,toCity,boardingPoint,droppingPoint,coachType,departureTime,arrivalTime,fareBDT,source\n';
      csvContent += routes
        .map((r) =>
          `"${r.operator.name}","${r.operator.vehicleType}","${r.fromCity}","${r.toCity}","${r.boardingPoint}","${r.droppingPoint}","${r.coachType}","${r.departureTime}","${r.arrivalTime}",${r.fareBDT},"${r.source}"`
        )
        .join('\n');
    } else if (entityType === 'packages') {
      const packages = await prisma.package.findMany({
        orderBy: { title: 'asc' },
      });
      csvContent = 'title,destination,pricePerPerson,durationDays,durationNights,country,source\n';
      csvContent += packages
        .map((p) =>
          `"${p.title}","${p.destination}",${p.pricePerPerson},${p.durationDays},${p.durationNights},"${p.country}","${p.source}"`
        )
        .join('\n');
    } else {
      return NextResponse.json({ error: 'Invalid entityType' }, { status: 400 });
    }

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
