import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateSlaDeadline } from '@/lib/crm/slaEngine';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { subject, category, priority = 'MEDIUM', description, actorName = 'Agent' } = body;

    const parent = await prisma.supportTicket.findUnique({ where: { id } });
    if (!parent) {
      return NextResponse.json({ success: false, error: 'Parent ticket not found' }, { status: 404 });
    }

    const count = await prisma.supportTicket.count();
    const ticketNumber = `TCK-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const now = new Date();
    const firstResponseDueAt = calculateSlaDeadline(now, 60);
    const resolutionDueAt = calculateSlaDeadline(now, 480);

    const childTicket = await prisma.supportTicket.create({
      data: {
        ticketNumber,
        customerId: parent.customerId,
        bookingId: parent.bookingId,
        parentTicketId: parent.id,
        category: category || parent.category,
        priority: priority || parent.priority,
        status: 'NEW',
        subject: subject.trim(),
        description: description?.trim() || `Split from ${parent.ticketNumber}`,
        assignedStaffId: parent.assignedStaffId,
        assignedStaffName: parent.assignedStaffName,
        firstResponseDueAt,
        resolutionDueAt,
        events: {
          create: [
            {
              eventType: 'STATUS_CHANGE',
              actorName,
              notes: `Split from parent ticket ${parent.ticketNumber}`,
            },
          ],
        },
      },
    });

    // Log split event on parent
    await prisma.ticketEvent.create({
      data: {
        ticketId: parent.id,
        eventType: 'STATUS_CHANGE',
        actorName,
        notes: `Secondary issue split into child ticket ${childTicket.ticketNumber}`,
      },
    });

    return NextResponse.json({ success: true, ticket: childTicket });
  } catch (error: any) {
    console.error('Error splitting ticket:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
