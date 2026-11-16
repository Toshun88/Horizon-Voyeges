import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { normalizePhone } from '@/lib/auth/validators';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = (searchParams.get('query') || searchParams.get('q') || '').trim();

    if (!query || query.length < 2) {
      return NextResponse.json({ success: true, bookings: [] });
    }

    const phoneNorm = normalizePhone(query);
    const phoneTarget = phoneNorm.valid ? phoneNorm.e164 : query;

    // Search by Reference, Phone, Name, or Ticket Number
    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          { bookingReference: { equals: query } },
          { bookingReference: { contains: query } },
          { guestPhone: { contains: phoneTarget } },
          { guestName: { contains: query } },
          { tickets: { some: { ticketNumber: { contains: query } } } },
          { tickets: { some: { documents: { some: { verificationCode: { contains: query } } } } } },
        ],
      },
      include: {
        items: true,
        payments: true,
        tickets: {
          include: { documents: true },
        },
        invoices: true,
        counterSale: true,
        refunds: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });

    // Format response and calculate refundable amount
    const formatted = bookings.map((b) => {
      const isPaid = b.status === 'PAID' || b.status === 'CONFIRMED';
      const isAlreadyRefunded = b.status === 'REFUNDED' || b.status === 'CANCELLED';

      // Stepped deduction estimation per BRTA rules
      // For Bus: 10% > 48h, 25% 24-48h, 50% 12-24h, 100% < 12h
      let estimatedDeductionPercent = 10;
      let departureDate: Date | null = null;

      try {
        if (b.items[0]?.detailsJson) {
          const parsed = JSON.parse(b.items[0].detailsJson);
          if (parsed.item?.date || parsed.item?.departureTime) {
            departureDate = new Date(parsed.item.date || parsed.item.departureTime);
          }
        }
      } catch {}

      if (departureDate && !isNaN(departureDate.getTime())) {
        const hoursUntilDeparture = (departureDate.getTime() - Date.now()) / (1000 * 60 * 60);
        if (hoursUntilDeparture < 12) {
          estimatedDeductionPercent = 100;
        } else if (hoursUntilDeparture < 24) {
          estimatedDeductionPercent = 50;
        } else if (hoursUntilDeparture < 48) {
          estimatedDeductionPercent = 25;
        } else {
          estimatedDeductionPercent = 10;
        }
      }

      const totalPaisa = b.totalAmountPaisa > 0 ? b.totalAmountPaisa : b.totalAmount * 100;
      const deductionPaisa = Math.round((totalPaisa * estimatedDeductionPercent) / 100);
      const refundablePaisa = Math.max(0, totalPaisa - deductionPaisa);

      return {
        id: b.id,
        bookingReference: b.bookingReference,
        bookingType: b.bookingType,
        status: b.status,
        ticketingStatus: b.ticketingStatus,
        customerName: b.guestName,
        customerPhone: b.guestPhone,
        customerEmail: b.guestEmail,
        totalAmountBDT: b.totalAmount,
        totalAmountPaisa: totalPaisa,
        createdAt: b.createdAt,
        items: b.items,
        payment: b.payments[0] || null,
        counterSale: b.counterSale || null,
        ticket: b.tickets[0] || null,
        invoice: b.invoices[0] || null,
        refunds: b.refunds,
        isEligibleForRefund: isPaid && !isAlreadyRefunded,
        refundEstimate: {
          estimatedDeductionPercent,
          deductionPaisa,
          deductionBDT: deductionPaisa / 100,
          refundablePaisa,
          refundableBDT: refundablePaisa / 100,
        },
      };
    });

    return NextResponse.json({ success: true, bookings: formatted });
  } catch (error: any) {
    console.error('Error looking up bookings:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
