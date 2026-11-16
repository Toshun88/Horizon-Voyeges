import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ ticketNumber: string }> }
) {
  try {
    const { ticketNumber } = await params;
    const { searchParams } = new URL(req.url);
    const identifier = searchParams.get('verify'); // phone or email for authentication

    const ticket = await prisma.supportTicket.findFirst({
      where: {
        OR: [
          { ticketNumber },
          { booking: { bookingReference: ticketNumber } },
        ],
      },
      include: {
        customer: true,
        booking: {
          select: {
            id: true,
            bookingReference: true,
            bookingType: true,
            status: true,
            guestName: true,
            guestPhone: true,
            guestEmail: true,
          },
        },
        events: {
          where: {
            eventType: { in: ['STATUS_CHANGE', 'NOTE_ADDED', 'SLA_BREACHED'] },
          },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            eventType: true,
            newValue: true,
            notes: true,
            createdAt: true,
          },
        },
        surveyResponses: true,
      },
    });

    if (!ticket) {
      return NextResponse.json({ success: false, error: 'No ticket found with this reference' }, { status: 404 });
    }

    // Simple verification check if identifier provided
    if (identifier) {
      const cleanIdent = identifier.trim().toLowerCase();
      const normPhone = CrmService.normalizePhone(cleanIdent);

      const matchCustomer =
        (ticket.customer?.primaryPhone && ticket.customer.primaryPhone === normPhone) ||
        (ticket.customer?.primaryEmail && ticket.customer.primaryEmail.toLowerCase() === cleanIdent);

      const matchBooking =
        (ticket.booking?.guestPhone && CrmService.normalizePhone(ticket.booking.guestPhone) === normPhone) ||
        (ticket.booking?.guestEmail && ticket.booking.guestEmail.toLowerCase() === cleanIdent);

      if (!matchCustomer && !matchBooking) {
        return NextResponse.json(
          { success: false, error: 'Verification failed: Phone or Email does not match this ticket record' },
          { status: 403 }
        );
      }
    }

    // Masked response for public view
    return NextResponse.json({
      success: true,
      ticket: {
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        subject: ticket.subject,
        description: ticket.description,
        resolutionNotes: ticket.resolutionNotes,
        createdAt: ticket.createdAt,
        resolvedAt: ticket.resolvedAt,
        bookingReference: ticket.booking?.bookingReference || null,
        bookingType: ticket.booking?.bookingType || null,
        events: ticket.events,
        hasSurveyResponse: ticket.surveyResponses.length > 0,
      },
    });
  } catch (error: any) {
    console.error('Error fetching customer request:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
