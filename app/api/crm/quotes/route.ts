import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const quotes = await prisma.crmQuote.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        lead: true,
        customer: true,
        convertedBooking: true,
      },
    });

    const formatted = quotes.map((q) => ({
      ...q,
      subtotalPaisa: Number(q.subtotalPaisa || 0),
      taxPaisa: Number(q.taxPaisa || 0),
      discountPaisa: Number(q.discountPaisa || 0),
      totalPaisa: Number(q.totalPaisa || 0),
      totalBDT: Number(q.totalPaisa || 0) / 100,
    }));

    return NextResponse.json({ success: true, count: quotes.length, quotes: formatted });
  } catch (error: any) {
    console.error('Error fetching quotes:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      leadId,
      customerId,
      title,
      destination,
      paxCount = 1,
      travelStartDate,
      travelEndDate,
      validDays = 7,
      subtotalBDT,
      taxBDT = 0,
      discountBDT = 0,
      itinerary = [],
      inclusions = [],
      exclusions = [],
      termsConditions,
    } = body;

    if (!title || !destination || subtotalBDT == null) {
      return NextResponse.json(
        { success: false, error: 'Title, destination, and subtotal are required' },
        { status: 400 }
      );
    }

    const count = await prisma.crmQuote.count();
    const quoteNumber = `QTE-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const subtotalPaisa = BigInt(Math.round(Number(subtotalBDT) * 100));
    const taxPaisa = BigInt(Math.round(Number(taxBDT) * 100));
    const discountPaisa = BigInt(Math.round(Number(discountBDT) * 100));
    const totalPaisa = subtotalPaisa + taxPaisa - discountPaisa;

    const validUntil = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000);

    const quote = await prisma.crmQuote.create({
      data: {
        quoteNumber,
        leadId: leadId || null,
        customerId: customerId || null,
        title: title.trim(),
        destination: destination.trim(),
        paxCount: parseInt(String(paxCount), 10) || 1,
        travelStartDate: travelStartDate ? new Date(travelStartDate) : null,
        travelEndDate: travelEndDate ? new Date(travelEndDate) : null,
        validUntil,
        subtotalPaisa,
        taxPaisa,
        discountPaisa,
        totalPaisa,
        currency: 'BDT',
        itineraryJson: JSON.stringify(itinerary),
        inclusionsJson: JSON.stringify(inclusions),
        exclusionsJson: JSON.stringify(exclusions),
        termsConditions:
          termsConditions ||
          'Quote valid for 7 days. 50% deposit confirms reservation. Final balance due 7 days prior to departure.',
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    // If linked to lead, advance lead stage to QUOTE_SENT
    if (leadId) {
      await prisma.crmLead.update({
        where: { id: leadId },
        data: { stage: 'QUOTE_SENT' },
      });
    }

    return NextResponse.json({
      success: true,
      quote: {
        ...quote,
        subtotalPaisa: Number(quote.subtotalPaisa),
        totalPaisa: Number(quote.totalPaisa),
      },
    });
  } catch (error: any) {
    console.error('Error creating quote:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
