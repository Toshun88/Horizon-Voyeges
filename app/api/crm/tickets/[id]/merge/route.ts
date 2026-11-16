import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { targetTicketId, actorName = 'Supervisor' } = body;

    if (!targetTicketId || targetTicketId === id) {
      return NextResponse.json({ success: false, error: 'Valid target ticket ID is required' }, { status: 400 });
    }

    const sourceTicket = await prisma.supportTicket.findUnique({ where: { id } });
    const targetTicket = await prisma.supportTicket.findUnique({ where: { id: targetTicketId } });

    if (!sourceTicket || !targetTicket) {
      return NextResponse.json({ success: false, error: 'Tickets not found' }, { status: 404 });
    }

    // Update source ticket to CLOSED and link
    await prisma.supportTicket.update({
      where: { id },
      data: {
        status: 'CLOSED',
        mergedIntoTicketId: targetTicket.id,
        resolutionNotes: `Merged into ${targetTicket.ticketNumber}`,
        events: {
          create: [
            {
              eventType: 'MERGED',
              actorName,
              oldValue: sourceTicket.status,
              newValue: 'CLOSED',
              notes: `Merged into target ticket ${targetTicket.ticketNumber}`,
            },
          ],
        },
      },
    });

    // Add event to target ticket
    await prisma.ticketEvent.create({
      data: {
        ticketId: targetTicket.id,
        eventType: 'MERGED',
        actorName,
        notes: `Duplicate ticket ${sourceTicket.ticketNumber} was merged into this ticket.`,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Ticket ${sourceTicket.ticketNumber} merged into ${targetTicket.ticketNumber}`,
    });
  } catch (error: any) {
    console.error('Error merging tickets:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
