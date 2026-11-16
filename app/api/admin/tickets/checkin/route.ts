import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, staffName = 'Gate Staff' } = body;

    if (!code) {
      return NextResponse.json({ error: 'Verification code or ticket number required' }, { status: 400 });
    }

    const normalizedCode = code.trim().toUpperCase();

    // Find ticket document or ticket
    const document = await prisma.ticketDocument.findFirst({
      where: {
        OR: [
          { verificationCode: normalizedCode },
          { ticket: { ticketNumber: normalizedCode } },
        ],
      },
      include: {
        ticket: {
          include: {
            booking: true,
          },
        },
      },
    });

    if (!document || !document.ticket) {
      return NextResponse.json(
        {
          success: false,
          error: `Code ${normalizedCode} not found in the ticketing registry`,
        },
        { status: 404 }
      );
    }

    const ticket = document.ticket;

    // Check duplicate check-in
    if (ticket.status === 'CHECKED_IN') {
      return NextResponse.json({
        success: false,
        duplicate: true,
        message: `DUPLICATE BOARDING WARNING: Ticket was already checked in on ${ticket.checkedInAt?.toLocaleString()} by staff ${ticket.checkedInBy || 'Agent'}!`,
        ticket: {
          ticketNumber: ticket.ticketNumber,
          productTitle: ticket.productTitle,
          passengerNames: ticket.passengerNames,
          checkedInAt: ticket.checkedInAt,
          checkedInBy: ticket.checkedInBy,
        },
      });
    }

    // Check if voided/cancelled
    if (ticket.status === 'VOIDED' || ticket.status === 'CANCELLED') {
      return NextResponse.json(
        {
          success: false,
          voided: true,
          message: `REJECTED: Ticket status is ${ticket.status}. Entry not permitted.`,
        },
        { status: 403 }
      );
    }

    // Mark as checked in
    const updatedTicket = await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: 'CHECKED_IN',
        checkedInAt: new Date(),
        checkedInBy: staffName,
      },
    });

    return NextResponse.json({
      success: true,
      duplicate: false,
      message: 'Boarding pass checked-in successfully.',
      ticket: {
        ticketNumber: updatedTicket.ticketNumber,
        productTitle: updatedTicket.productTitle,
        passengerNames: updatedTicket.passengerNames,
        checkedInAt: updatedTicket.checkedInAt,
        checkedInBy: updatedTicket.checkedInBy,
      },
    });
  } catch (error: any) {
    console.error('[CheckInAPI] Error:', error);
    return NextResponse.json({ error: error.message || 'Check-in failed' }, { status: 500 });
  }
}
