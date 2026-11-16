import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const quote = await prisma.crmQuote.findUnique({
      where: { id },
      include: {
        lead: true,
        customer: true,
      },
    });

    if (!quote) {
      return NextResponse.json({ success: false, error: 'Quote not found' }, { status: 404 });
    }

    if (quote.status === 'CONVERTED') {
      return NextResponse.json(
        { success: false, error: 'Quote has already been converted to a booking' },
        { status: 400 }
      );
    }

    const guestName = quote.customer?.name || quote.lead?.contactName || 'Valued Traveler';
    const guestPhone = quote.customer?.primaryPhone || quote.lead?.contactPhone || '+8801700000000';
    const guestEmail = quote.customer?.primaryEmail || quote.lead?.contactEmail || 'customer@horizonvoyages.com';

    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingReference = `HV-PKG-${new Date().getFullYear()}${randSuffix}`;
    const totalPaisaNumber = Number(quote.totalPaisa || 0);
    const totalBDT = Math.round(totalPaisaNumber / 100);

    // Create booking through the standard schema
    const booking = await prisma.booking.create({
      data: {
        bookingReference,
        bookingType: 'PACKAGE',
        userId: quote.customer?.userId || null,
        guestName,
        guestPhone,
        guestEmail,
        totalAmount: totalBDT,
        totalAmountPaisa: totalPaisaNumber,
        currency: quote.currency || 'BDT',
        status: 'CONFIRMED',
        ticketingStatus: 'ISSUED',
        items: {
          create: [
            {
              itemType: 'PACKAGE',
              title: `${quote.title} (${quote.destination} - ${quote.paxCount} Pax)`,
              description: `Itinerary Quote ${quote.quoteNumber}`,
              detailsJson: JSON.stringify({
                paxCount: quote.paxCount,
                destination: quote.destination,
                quoteNumber: quote.quoteNumber,
              }),
            },
          ],
        },
      },
    });

    // Update Quote status
    await prisma.crmQuote.update({
      where: { id },
      data: {
        status: 'CONVERTED',
        convertedBookingId: booking.id,
      },
    });

    // Advance Lead to WON if exists
    if (quote.leadId) {
      await prisma.crmLead.update({
        where: { id: quote.leadId },
        data: {
          stage: 'WON',
          winLossReason: `Quote ${quote.quoteNumber} converted to official booking ${bookingReference}`,
        },
      });
    }

    // Update Customer Lifetime Value
    if (quote.customerId) {
      const cust = await prisma.customer.findUnique({ where: { id: quote.customerId } });
      if (cust) {
        await prisma.customer.update({
          where: { id: quote.customerId },
          data: {
            totalBookingsCount: cust.totalBookingsCount + 1,
            lifetimeValuePaisa: (cust.lifetimeValuePaisa || BigInt(0)) + (quote.totalPaisa || BigInt(0)),
          },
        });
      }
    }

    // Audit Log
    await prisma.auditLog.create({
      data: {
        action: 'QUOTE_CONVERTED',
        actor: 'STAFF',
        entityType: 'BOOKING',
        entityId: booking.id,
        detailsJson: JSON.stringify({
          quoteNumber: quote.quoteNumber,
          bookingReference,
          totalBDT,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Quote successfully converted to Booking ${bookingReference}!`,
      bookingId: booking.id,
      bookingReference,
    });
  } catch (error: any) {
    console.error('Error converting quote to booking:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
