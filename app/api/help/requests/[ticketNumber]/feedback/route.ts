import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ ticketNumber: string }> }
) {
  try {
    const { ticketNumber } = await params;
    const body = await req.json();
    const { csatScore, npsScore, feedbackText, channel = 'WEB' } = body;

    if (!csatScore || csatScore < 1 || csatScore > 5) {
      return NextResponse.json({ success: false, error: 'CSAT score must be an integer between 1 and 5' }, { status: 400 });
    }

    const ticket = await prisma.supportTicket.findUnique({
      where: { ticketNumber },
      include: { surveyResponses: true },
    });

    if (!ticket) {
      return NextResponse.json({ success: false, error: 'Ticket not found' }, { status: 404 });
    }

    if (ticket.surveyResponses.length > 0) {
      return NextResponse.json({ success: false, error: 'Feedback already submitted for this ticket' }, { status: 400 });
    }

    const survey = await prisma.surveyResponse.create({
      data: {
        ticketId: ticket.id,
        customerId: ticket.customerId,
        bookingId: ticket.bookingId,
        agentId: ticket.assignedStaffId,
        csatScore: parseInt(String(csatScore), 10),
        npsScore: npsScore != null ? parseInt(String(npsScore), 10) : null,
        feedbackText: feedbackText?.trim() || null,
        channel,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your feedback has been recorded.',
      surveyId: survey.id,
    });
  } catch (error: any) {
    console.error('Error recording customer feedback:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
