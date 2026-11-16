import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import { SecurityService } from '@/lib/security';

interface ValidationError {
  row: number;
  message: string;
}

// Simple robust CSV parser handling commas, quotes, and newlines
function parseCsv(text: string): string[][] {
  const lines: string[][] = [];
  const rawLines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  for (const line of rawLines) {
    const row: string[] = [];
    let insideQuote = false;
    let field = '';
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        insideQuote = !insideQuote;
      } else if (char === ',' && !insideQuote) {
        row.push(field.trim());
        field = '';
      } else {
        field += char;
      }
    }
    row.push(field.trim());
    lines.push(row);
  }
  return lines;
}

export async function POST(request: Request) {
  try {
    const config = getServerConfig();
    const body = await request.json();
    const { passcode, entityType, csvContent } = body;

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin passcode' }, { status: 401 });
    }

    if (!csvContent || typeof csvContent !== 'string') {
      return NextResponse.json({ error: 'Missing csvContent' }, { status: 400 });
    }

    const rows = parseCsv(csvContent);
    if (rows.length < 2) {
      return NextResponse.json(
        { error: 'CSV must contain at least a header row and one data row' },
        { status: 400 }
      );
    }

    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const dataRows = rows.slice(1);

    const errors: ValidationError[] = [];
    let importedCount = 0;

    if (entityType === 'hotels') {
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2;
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = row[idx] || '';
        });

        const name = rowObj['name'] || rowObj['hotelname'];
        const city = rowObj['city'];
        const startingPrice = parseInt(rowObj['startingprice'] || rowObj['price'] || '0', 10);
        const starRating = parseInt(rowObj['starrating'] || rowObj['stars'] || '3', 10);

        if (!name) {
          errors.push({ row: rowNum, message: 'Hotel name is required' });
          continue;
        }
        if (!city) {
          errors.push({ row: rowNum, message: 'City is required' });
          continue;
        }
        if (isNaN(startingPrice) || startingPrice <= 0) {
          errors.push({ row: rowNum, message: 'Starting price must be a positive number' });
          continue;
        }
        if (starRating < 1 || starRating > 5) {
          errors.push({ row: rowNum, message: 'Star rating must be between 1 and 5' });
          continue;
        }

        const slug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

        await prisma.hotel.upsert({
          where: { slug },
          update: {
            name,
            city,
            location: rowObj['location'] || `${city}, Bangladesh`,
            area: rowObj['area'] || city,
            address: rowObj['address'] || `${city}, Bangladesh`,
            starRating,
            startingPrice,
            description: rowObj['description'] || `${name} offers world-class hospitality in ${city}.`,
            mainImage: rowObj['mainimage'] || rowObj['image'] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
            source: 'manual',
            lastUpdatedAt: new Date(),
            lastVerifiedAt: new Date(),
          },
          create: {
            name,
            slug,
            city,
            location: rowObj['location'] || `${city}, Bangladesh`,
            area: rowObj['area'] || city,
            address: rowObj['address'] || `${city}, Bangladesh`,
            starRating,
            guestRating: parseFloat(rowObj['guestrating'] || '4.5'),
            reviewCount: parseInt(rowObj['reviewcount'] || '12', 10),
            startingPrice,
            description: rowObj['description'] || `${name} offers world-class hospitality in ${city}.`,
            mainImage: rowObj['mainimage'] || rowObj['image'] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
            images: '[]',
            amenities: JSON.stringify(['Free Wi-Fi', 'Air Conditioning', 'Complimentary Breakfast']),
            source: 'manual',
            sourceId: `csv-import-${Date.now()}`,
            lastUpdatedAt: new Date(),
            lastVerifiedAt: new Date(),
          },
        });
        importedCount++;
      }
    } else if (entityType === 'operators') {
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2;
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = row[idx] || '';
        });

        const name = rowObj['name'] || rowObj['operatorname'];
        const vehicleType = (rowObj['vehicletype'] || 'BUS').toUpperCase();

        if (!name) {
          errors.push({ row: rowNum, message: 'Operator name is required' });
          continue;
        }
        if (vehicleType !== 'BUS' && vehicleType !== 'LAUNCH') {
          errors.push({ row: rowNum, message: 'Vehicle type must be BUS or LAUNCH' });
          continue;
        }

        const existing = await prisma.transportOperator.findFirst({ where: { name } });
        if (existing) {
          await prisma.transportOperator.update({
            where: { id: existing.id },
            data: {
              vehicleType,
              phone: rowObj['phone'] || existing.phone,
              licenseNumber: rowObj['licensenumber'] || existing.licenseNumber,
              contactPerson: rowObj['contactperson'] || existing.contactPerson,
              source: 'manual',
              lastUpdatedAt: new Date(),
            },
          });
        } else {
          await prisma.transportOperator.create({
            data: {
              name,
              nameBn: rowObj['namebn'],
              vehicleType,
              phone: rowObj['phone'],
              email: rowObj['email'],
              licenseNumber: rowObj['licensenumber'],
              contactPerson: rowObj['contactperson'],
              contractStatus: rowObj['contractstatus'] || 'ACTIVE',
              source: 'manual',
              lastUpdatedAt: new Date(),
            },
          });
        }
        importedCount++;
      }
    } else if (entityType === 'routes') {
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2;
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = row[idx] || '';
        });

        const operatorName = rowObj['operatorname'] || rowObj['operator'];
        const fromCity = rowObj['fromcity'] || rowObj['from'];
        const toCity = rowObj['tocity'] || rowObj['to'];
        const fareBDT = parseInt(rowObj['farebdt'] || rowObj['fare'] || '0', 10);
        const depTime = rowObj['departuretime'] || rowObj['departs'] || '08:00 AM';
        const arrTime = rowObj['arrivaltime'] || rowObj['arrives'] || '04:00 PM';
        const coach = rowObj['coachtype'] || rowObj['coach'] || 'AC Business Deluxe';

        if (!operatorName) {
          errors.push({ row: rowNum, message: 'Operator name is required' });
          continue;
        }
        if (!fromCity || !toCity) {
          errors.push({ row: rowNum, message: 'fromCity and toCity are required' });
          continue;
        }
        if (isNaN(fareBDT) || fareBDT <= 0) {
          errors.push({ row: rowNum, message: 'Fare must be greater than 0' });
          continue;
        }

        const operator = await prisma.transportOperator.findFirst({
          where: { name: { contains: operatorName } },
        });

        if (!operator) {
          errors.push({ row: rowNum, message: `Operator '${operatorName}' not found in database` });
          continue;
        }

        await prisma.transportRoute.create({
          data: {
            operatorId: operator.id,
            fromCity,
            toCity,
            boardingPoint: rowObj['boardingpoint'] || `${fromCity} Central Terminal`,
            droppingPoint: rowObj['droppingpoint'] || `${toCity} Terminal`,
            coachType: coach,
            departureTime: depTime,
            arrivalTime: arrTime,
            fareBDT,
            totalSeats: parseInt(rowObj['totalseats'] || '40', 10),
            source: 'manual',
            lastUpdatedAt: new Date(),
          },
        });
        importedCount++;
      }
    } else if (entityType === 'packages') {
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2;
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = row[idx] || '';
        });

        const title = rowObj['title'] || rowObj['packagename'];
        const destination = rowObj['destination'];
        const priceBDT = parseInt(rowObj['pricebdt'] || rowObj['price'] || '0', 10);
        const durationDays = parseInt(rowObj['durationdays'] || rowObj['days'] || '3', 10);

        if (!title) {
          errors.push({ row: rowNum, message: 'Package title is required' });
          continue;
        }
        if (!destination) {
          errors.push({ row: rowNum, message: 'Destination is required' });
          continue;
        }
        if (isNaN(priceBDT) || priceBDT <= 0) {
          errors.push({ row: rowNum, message: 'Price must be greater than 0' });
          continue;
        }

        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

        await prisma.package.upsert({
          where: { slug },
          update: {
            title,
            destination,
            pricePerPerson: priceBDT,
            durationDays,
            source: 'manual',
            lastUpdatedAt: new Date(),
          },
          create: {
            title,
            slug,
            destination,
            pricePerPerson: priceBDT,
            originalPrice: Math.round(priceBDT * 1.2),
            durationDays,
            durationNights: Math.max(1, durationDays - 1),
            description: rowObj['description'] || `Explore breathtaking ${destination} with Horizon Voyages.`,
            mainImage: rowObj['image'] || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
            images: JSON.stringify([rowObj['image'] || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800']),
            inclusions: JSON.stringify(['Hotel Stay', 'Transport', 'Meals']),
            exclusions: JSON.stringify(['Personal Expenses', 'Tips']),
            itinerary: JSON.stringify([{ day: 1, title: 'Arrival & Welcome', description: 'Check-in and orientation' }]),
            source: 'manual',
            lastUpdatedAt: new Date(),
          },
        });
        importedCount++;
      }
    } else {
      return NextResponse.json(
        { error: `Unsupported entityType: ${entityType}. Supported: hotels, operators, routes, packages` },
        { status: 400 }
      );
    }

    await SecurityService.logAudit({
      action: 'ADMIN_INVENTORY_CSV_IMPORT',
      actor: 'ADMIN',
      entityType: 'INVENTORY',
      entityId: `csv-${entityType}`,
      details: {
        totalRows: dataRows.length,
        importedCount,
        failedCount: errors.length,
      },
    });

    return NextResponse.json({
      success: true,
      entityType,
      totalRows: dataRows.length,
      importedCount,
      failedCount: errors.length,
      errors,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
