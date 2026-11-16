import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'tickets'; // tickets, customers, leads, csat

    let csvContent = '';
    let filename = `horizon_export_${type}_${Date.now()}.csv`;

    if (type === 'tickets') {
      const tickets = await prisma.supportTicket.findMany({
        orderBy: { createdAt: 'desc' },
        include: { customer: true, booking: true },
      });

      const header = 'TicketNumber,Category,Priority,Status,Subject,CustomerName,Phone,BookingRef,CreatedAt,ResolvedAt,ResolutionNotes\n';
      const rows = tickets.map((t) =>
        [
          t.ticketNumber,
          t.category,
          t.priority,
          t.status,
          `"${(t.subject || '').replace(/"/g, '""')}"`,
          `"${(t.customer?.name || '').replace(/"/g, '""')}"`,
          t.customer?.primaryPhone || '',
          t.booking?.bookingReference || '',
          t.createdAt.toISOString(),
          t.resolvedAt ? t.resolvedAt.toISOString() : '',
          `"${(t.resolutionNotes || '').replace(/"/g, '""')}"`,
        ].join(',')
      );
      csvContent = header + rows.join('\n');
    } else if (type === 'customers') {
      const customers = await prisma.customer.findMany({
        orderBy: { lifetimeValuePaisa: 'desc' },
      });

      const header = 'CustomerId,Name,Phone,Email,VIP,TotalBookings,LifetimeValueBDT,ConsentMarketing,CreatedAt\n';
      const rows = customers.map((c) =>
        [
          c.id,
          `"${c.name.replace(/"/g, '""')}"`,
          c.primaryPhone || '',
          c.primaryEmail || '',
          c.isVip ? 'YES' : 'NO',
          c.totalBookingsCount,
          Number(c.lifetimeValuePaisa || 0) / 100,
          c.consentMarketing ? 'YES' : 'NO',
          c.createdAt.toISOString(),
        ].join(',')
      );
      csvContent = header + rows.join('\n');
    } else {
      const leads = await prisma.crmLead.findMany({
        orderBy: { createdAt: 'desc' },
      });

      const header = 'LeadNumber,Title,ContactName,Phone,Email,Destination,Pax,BudgetBDT,Stage,Source,CreatedAt\n';
      const rows = leads.map((l) =>
        [
          l.leadNumber,
          `"${l.title.replace(/"/g, '""')}"`,
          `"${l.contactName.replace(/"/g, '""')}"`,
          l.contactPhone,
          l.contactEmail || '',
          l.destination || '',
          l.paxCount,
          l.budgetBdt || 0,
          l.stage,
          l.source,
          l.createdAt.toISOString(),
        ].join(',')
      );
      csvContent = header + rows.join('\n');
    }

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('Error exporting CSV:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
