import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { bookingReference, reason, printerType = 'THERMAL_80MM' } = body;

    if (!bookingReference || !reason || reason.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'Booking reference and a detailed reprint reason (minimum 5 chars) are required' },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findUnique({
      where: { bookingReference },
      include: {
        counterSale: true,
        tickets: {
          include: { documents: true },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    // Update reprint count in CounterSale if exists
    if (booking.counterSale) {
      await prisma.counterSale.update({
        where: { id: booking.counterSale.id },
        data: {
          reprintCount: { increment: 1 },
          lastReprintAt: new Date(),
          lastReprintReason: reason.trim(),
        },
      });
    }

    // Log in AuditLog
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        actor: session.user.role,
        action: 'TICKET_REPRINT',
        entityType: 'BOOKING',
        entityId: booking.id,
        detailsJson: JSON.stringify({
          bookingReference,
          reprintCount: (booking.counterSale?.reprintCount || 0) + 1,
          reason: reason.trim(),
          printerType,
        }),
        severity: 'INFO',
      },
    });

    // Generate duplicate document with prominent watermark
    const document = await DocumentGenerator.issueDocuments({
      bookingId: booking.id,
      operator: session.user.name,
      customWatermark: 'DUPLICATE COPY',
    });

    return NextResponse.json({
      success: true,
      message: 'Duplicate ticket issued with watermark',
      data: {
        bookingReference: booking.bookingReference,
        ticketNumber: document.ticketNumber,
        watermark: document.watermark,
        htmlSnapshot: document.htmlSnapshot,
        verificationCode: document.verificationCode,
        qrPayload: document.qrPayload,
        reprintCount: (booking.counterSale?.reprintCount || 0) + 1,
      },
    });
  } catch (error: any) {
    console.error('Error reprinting ticket:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
