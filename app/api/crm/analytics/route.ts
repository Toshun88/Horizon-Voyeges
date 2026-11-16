import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function GET(req: NextRequest) {
  try {
    // 1. Total & Status Breakdowns for Tickets
    const totalTickets = await prisma.supportTicket.count();
    const openTickets = await prisma.supportTicket.count({
      where: { status: { in: ['NEW', 'OPEN', 'WAITING_ON_CUSTOMER', 'WAITING_ON_SUPPLIER'] } },
    });
    const resolvedTickets = await prisma.supportTicket.count({
      where: { status: { in: ['RESOLVED', 'CLOSED'] } },
    });

    // 2. SLA Breaches
    const breachedTickets = await prisma.supportTicket.count({
      where: {
        OR: [{ isFirstResponseBreached: true }, { isResolutionBreached: true }],
      },
    });

    const breachRate = totalTickets > 0 ? Math.round((breachedTickets / totalTickets) * 100) : 0;

    // 3. Category Breakdown
    const categoriesGroup = await prisma.supportTicket.groupBy({
      by: ['category'],
      _count: { id: true },
    });

    // 4. Priority Breakdown
    const prioritiesGroup = await prisma.supportTicket.groupBy({
      by: ['priority'],
      _count: { id: true },
    });

    // 5. Channel Volume from Conversations
    const channelsGroup = await prisma.conversation.groupBy({
      by: ['channel'],
      _count: { id: true },
    });

    // 6. Authentic CSAT & NPS from real SurveyResponse rows (Non-Negotiable Rule 2)
    const surveys = await prisma.surveyResponse.findMany({
      select: { csatScore: true, npsScore: true },
    });
    const csatMetrics = CrmService.calculateCsatNps(surveys);

    // 7. Lead Conversion Metrics
    const totalLeads = await prisma.crmLead.count();
    const wonLeads = await prisma.crmLead.count({ where: { stage: 'WON' } });
    const lostLeads = await prisma.crmLead.count({ where: { stage: 'LOST' } });
    const leadConversionRate = totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0;

    // 8. Total Customers & LTV
    const totalCustomers = await prisma.customer.count();
    const vipCustomers = await prisma.customer.count({ where: { isVip: true } });

    return NextResponse.json({
      success: true,
      metrics: {
        totalTickets,
        openTickets,
        resolvedTickets,
        breachedTickets,
        breachRate,
        categories: categoriesGroup.map((c) => ({ category: c.category, count: c._count.id })),
        priorities: prioritiesGroup.map((p) => ({ priority: p.priority, count: p._count.id })),
        channels: channelsGroup.map((ch) => ({ channel: ch.channel, count: ch._count.id })),
        csat: csatMetrics,
        leads: {
          total: totalLeads,
          won: wonLeads,
          lost: lostLeads,
          conversionRate: leadConversionRate,
        },
        customers: {
          total: totalCustomers,
          vip: vipCustomers,
        },
      },
    });
  } catch (error: any) {
    console.error('Error computing CRM analytics:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
