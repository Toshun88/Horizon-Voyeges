import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { createBookingIntent, attachIntentCookie } from '@/lib/booking/bookingIntent';
import { RealOptionSchema } from '@/lib/ai-planner/schemas';
import { z } from 'zod';

const BookOptionRequestSchema = z.object({
  option: RealOptionSchema,
  passengersCount: z.number().int().min(1).default(1),
  returnUrl: z.string().default('/booking'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();

    // Enforce authentication at booking step
    if (!session || !session.userId) {
      return NextResponse.json(
        {
          success: false,
          requireLogin: true,
          error: 'Authentication required. Please sign in or create an account to book your selected trip option.',
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parseResult = BookOptionRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid option payload.' },
        { status: 400 }
      );
    }

    const { option, passengersCount, returnUrl } = parseResult.data;

    // 1. Verify availability and price fresh snapshot
    // Expired check: If expiresAt has passed, warn or re-confirm
    const isExpired = new Date(option.expiresAt).getTime() < Date.now();
    if (isExpired) {
      return NextResponse.json(
        {
          success: false,
          expired: true,
          error: 'This fare quote or room hold has expired. Please refresh your plan options to retrieve the latest live rates.',
        },
        { status: 409 }
      );
    }

    // 2. Create official BookingIntent record
    const { intentToken, intent } = await createBookingIntent(
      {
        productType: option.productType,
        productTitle: option.title,
        itemId: option.supplierReference,
        itemPayload: option.bookingActionPayload || {
          productType: option.productType,
          supplierReference: option.supplierReference,
          priceBDT: option.priceBDT,
        },
        searchParams: {
          origin: option.origin,
          destination: option.destination,
          tripId: id,
        },
        passengersCount,
        priceShownBDT: option.priceBDT,
        currency: 'BDT',
        returnUrl,
      },
      session.userId
    );

    // 3. Update TripOption isSelected flag if in DB
    if (id && id !== 'preview') {
      await prisma.tripOption.updateMany({
        where: {
          tripId: id,
          supplierReference: option.supplierReference,
        },
        data: {
          isSelected: true,
        },
      });
    }

    const res = NextResponse.json({
      success: true,
      intentToken,
      redirectUrl: `/booking?intent=${intentToken}`,
      intent: {
        id: intent.id,
        productType: intent.productType,
        productTitle: intent.productTitle,
        priceShownBDT: intent.priceShownBDT,
        passengersCount: intent.passengersCount,
      },
      message: 'Booking draft created. Proceeding to traveler details & autofill.',
    });

    attachIntentCookie(res, intentToken);
    return res;
  } catch (err: any) {
    console.error('[API: /api/trips/[id]/book-intent] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to prepare booking intent' },
      { status: 500 }
    );
  }
}
