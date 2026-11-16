import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import { SecurityService } from '@/lib/security';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getServerConfig();
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin passcode' }, { status: 401 });
    }

    const suppliers = await prisma.supplier.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, suppliers });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const config = getServerConfig();
    const body = await request.json();
    const { passcode, name, category, contactEmail, contactPhone, commissionRatePercent, apiStatus } = body;

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin passcode' }, { status: 401 });
    }

    if (!name || !category) {
      return NextResponse.json({ error: 'Supplier name and category are required' }, { status: 400 });
    }

    const supplier = await prisma.supplier.create({
      data: {
        name,
        category,
        contactEmail: contactEmail || null,
        contactPhone: contactPhone || null,
        commissionRatePercent: commissionRatePercent ? parseFloat(commissionRatePercent) : 5.0,
        apiStatus: apiStatus || 'SANDBOX',
        source: 'manual',
      },
    });

    await SecurityService.logAudit({
      action: 'ADMIN_SUPPLIER_CREATED',
      actor: 'ADMIN',
      entityType: 'INVENTORY',
      entityId: supplier.id,
      details: { name, category, apiStatus },
    });

    return NextResponse.json({ success: true, supplier });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const config = getServerConfig();
    const body = await request.json();
    const { passcode, id, apiStatus, commissionRatePercent, averageLatencyMs, errorRatePercent } = body;

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!id) {
      return NextResponse.json({ error: 'Missing supplier id' }, { status: 400 });
    }

    const data: any = {};
    if (apiStatus !== undefined) data.apiStatus = apiStatus;
    if (commissionRatePercent !== undefined) data.commissionRatePercent = parseFloat(commissionRatePercent);
    if (averageLatencyMs !== undefined) data.averageLatencyMs = parseInt(averageLatencyMs, 10);
    if (errorRatePercent !== undefined) data.errorRatePercent = parseFloat(errorRatePercent);

    const updated = await prisma.supplier.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, supplier: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
