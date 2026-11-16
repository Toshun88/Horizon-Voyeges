import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const stage = searchParams.get('stage');
    const source = searchParams.get('source');

    const where: any = {};
    if (stage && stage !== 'ALL') where.stage = stage;
    if (source && source !== 'ALL') where.source = source;

    const leads = await prisma.crmLead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: true,
        quotes: true,
        tasks: { where: { status: 'PENDING' } },
      },
    });

    return NextResponse.json({ success: true, count: leads.length, leads });
  } catch (error: any) {
    console.error('Error fetching leads:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      title,
      contactName,
      contactPhone,
      contactEmail,
      source = 'PACKAGE_INQUIRY',
      utmSource,
      utmMedium,
      utmCampaign,
      destination,
      travelDate,
      paxCount = 1,
      budgetBdt,
      notes,
    } = body;

    if (!contactName || !contactPhone) {
      return NextResponse.json({ success: false, error: 'Name and Phone are required' }, { status: 400 });
    }

    // Auto-resolve or create Customer identity
    const { customer } = await CrmService.findOrCreateCustomer({
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
      source: `LEAD_${source}`,
    });

    const count = await prisma.crmLead.count();
    const leadNumber = `LED-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const lead = await prisma.crmLead.create({
      data: {
        leadNumber,
        customerId: customer.id,
        title: title || `${destination || 'Travel'} Enquiry for ${contactName}`,
        contactName,
        contactPhone: CrmService.normalizePhone(contactPhone),
        contactEmail: contactEmail ? contactEmail.trim().toLowerCase() : null,
        source,
        utmSource,
        utmMedium,
        utmCampaign,
        destination,
        travelDate: travelDate ? new Date(travelDate) : null,
        paxCount: parseInt(String(paxCount), 10) || 1,
        budgetBdt: budgetBdt ? parseInt(String(budgetBdt), 10) : null,
        stage: 'NEW',
        notes,
      },
    });

    return NextResponse.json({ success: true, lead });
  } catch (error: any) {
    console.error('Error creating lead:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
