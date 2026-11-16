import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        contactMethods: true,
        customerTags: { include: { tag: true } },
        supportNotes: { orderBy: { createdAt: 'desc' } },
        crmTasks: { orderBy: { dueDate: 'asc' } },
        supportTickets: { orderBy: { createdAt: 'desc' } },
        conversations: { orderBy: { lastMessageAt: 'desc' }, take: 5 },
      },
    });

    if (!customer) {
      return NextResponse.json({ success: false, error: 'Customer not found' }, { status: 404 });
    }

    // Find all bookings across verticals
    const phone = customer.primaryPhone;
    const email = customer.primaryEmail;

    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          ...(customer.userId ? [{ userId: customer.userId }] : []),
          ...(phone ? [{ guestPhone: phone }] : []),
          ...(email ? [{ guestEmail: email }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        payments: true,
        refunds: true,
        tickets: { include: { documents: true } },
      },
    });

    // Default masked PII (Non-Negotiable Rule 1)
    const profile = {
      id: customer.id,
      name: customer.name,
      primaryPhone: customer.primaryPhone,
      maskedPhone: CrmService.maskPhone(customer.primaryPhone),
      primaryEmail: customer.primaryEmail,
      maskedEmail: CrmService.maskEmail(customer.primaryEmail),
      maskedNid: CrmService.maskNid(customer.maskedNid),
      maskedPassport: CrmService.maskPassport(customer.maskedPassport),
      isVip: customer.isVip,
      preferredChannel: customer.preferredChannel,
      language: customer.language,
      lifetimeValueBDT: Number(customer.lifetimeValuePaisa || 0) / 100,
      totalBookingsCount: customer.totalBookingsCount,
      consentMarketing: customer.consentMarketing,
      consentMarketingAt: customer.consentMarketingAt,
      consentSource: customer.consentSource,
      notes: customer.notes,
      createdAt: customer.createdAt,
      tags: customer.customerTags.map((ct) => ct.tag),
      contactMethods: customer.contactMethods,
      supportNotes: customer.supportNotes,
      crmTasks: customer.crmTasks,
      supportTickets: customer.supportTickets,
      conversations: customer.conversations,
      bookings,
    };

    return NextResponse.json({ success: true, customer: profile });
  } catch (error: any) {
    console.error('Error fetching 360 customer profile:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
