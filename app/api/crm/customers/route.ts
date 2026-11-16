import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search');
    const vip = searchParams.get('vip');

    const where: any = {};
    if (vip === 'true') where.isVip = true;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { primaryPhone: { contains: search } },
        { primaryEmail: { contains: search } },
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      orderBy: { lifetimeValuePaisa: 'desc' },
      take: 100,
    });

    const masked = customers.map((c) => ({
      id: c.id,
      name: c.name,
      primaryPhone: c.primaryPhone,
      maskedPhone: CrmService.maskPhone(c.primaryPhone),
      primaryEmail: c.primaryEmail,
      maskedEmail: CrmService.maskEmail(c.primaryEmail),
      isVip: c.isVip,
      preferredChannel: c.preferredChannel,
      language: c.language,
      lifetimeValuePaisa: Number(c.lifetimeValuePaisa || 0),
      totalBookingsCount: c.totalBookingsCount,
      consentMarketing: c.consentMarketing,
    }));

    return NextResponse.json({ success: true, count: masked.length, customers: masked });
  } catch (error: any) {
    console.error('Error listing customers:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
