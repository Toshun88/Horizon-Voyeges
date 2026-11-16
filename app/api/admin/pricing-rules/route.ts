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

    const rules = await prisma.dynamicPricingRule.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, rules });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const config = getServerConfig();
    const body = await request.json();
    const { passcode, name, entityType, ruleType, adjustmentType, adjustmentValue, startDate, endDate } = body;

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin passcode' }, { status: 401 });
    }

    if (!name || !entityType || !ruleType || !adjustmentType || adjustmentValue === undefined) {
      return NextResponse.json({ error: 'Missing required pricing rule fields' }, { status: 400 });
    }

    const rule = await prisma.dynamicPricingRule.create({
      data: {
        name,
        entityType,
        ruleType,
        adjustmentType,
        adjustmentValue: parseFloat(adjustmentValue),
        startDate: startDate || null,
        endDate: endDate || null,
        isActive: true,
        source: 'manual',
      },
    });

    await SecurityService.logAudit({
      action: 'ADMIN_PRICING_RULE_CREATED',
      actor: 'ADMIN',
      entityType: 'INVENTORY',
      entityId: rule.id,
      details: { name, adjustmentType, adjustmentValue },
    });

    return NextResponse.json({ success: true, rule });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const config = getServerConfig();
    const body = await request.json();
    const { passcode, id, isActive, adjustmentValue } = body;

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!id) {
      return NextResponse.json({ error: 'Missing rule id' }, { status: 400 });
    }

    const data: any = {};
    if (isActive !== undefined) data.isActive = isActive;
    if (adjustmentValue !== undefined) data.adjustmentValue = parseFloat(adjustmentValue);

    const updated = await prisma.dynamicPricingRule.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, rule: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getServerConfig();
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');
    const id = searchParams.get('id');

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!id) {
      return NextResponse.json({ error: 'Missing rule id' }, { status: 400 });
    }

    await prisma.dynamicPricingRule.delete({ where: { id } });
    return NextResponse.json({ success: true, message: `Rule ${id} deleted` });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
