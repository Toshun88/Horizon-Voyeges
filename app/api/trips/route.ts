import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { TripPlanSchema } from '@/lib/ai-planner/schemas';
import { z } from 'zod';

const SaveTripPayloadSchema = z.object({
  plan: TripPlanSchema,
  status: z.enum(['DRAFT', 'SAVED', 'BOOKED', 'ARCHIVED']).default('SAVED'),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to view saved trips.' },
        { status: 401 }
      );
    }

    const trips = await prisma.trip.findMany({
      where: { userId: session.userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
        options: true,
      },
    });

    return NextResponse.json({
      success: true,
      trips,
    });
  } catch (err: any) {
    console.error('[API: GET /api/trips] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to fetch trips' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json(
        { success: false, error: 'Please log in or create an account to save your trip.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parseResult = SaveTripPayloadSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid trip plan schema.' },
        { status: 400 }
      );
    }

    const { plan, status } = parseResult.data;

    // Check if trip already exists for this user to update or create new
    const existing = await prisma.trip.findFirst({
      where: {
        id: plan.id,
        userId: session.userId,
      },
    });

    if (existing) {
      // Update existing trip and push new version
      const nextVersionNumber = plan.versionNumber || 1;
      const newVersion = await prisma.tripVersion.create({
        data: {
          tripId: existing.id,
          versionNumber: nextVersionNumber,
          planJson: JSON.stringify(plan),
          diffSummary: 'User saved changes to trip plan.',
          createdBy: 'user',
        },
      });

      const updated = await prisma.trip.update({
        where: { id: existing.id },
        data: {
          title: plan.title,
          status,
          destinationSummary: plan.destinationSummary,
          startDate: plan.startDate || null,
          endDate: plan.endDate || null,
          budgetMin: plan.budget.totalBDT,
          budgetMax: plan.budget.totalBDT,
          currentVersionId: newVersion.id,
        },
      });

      return NextResponse.json({
        success: true,
        tripId: updated.id,
        message: 'Trip updated successfully.',
      });
    }

    // Create new Trip record
    const createdTrip = await prisma.trip.create({
      data: {
        userId: session.userId,
        title: plan.title,
        status,
        destinationSummary: plan.destinationSummary,
        startDate: plan.startDate || null,
        endDate: plan.endDate || null,
        travelersJson: JSON.stringify(plan.travelers),
        budgetMin: plan.budget.totalBDT,
        budgetMax: plan.budget.totalBDT,
        currency: plan.currency,
      },
    });

    // Create initial TripVersion
    const initialVersion = await prisma.tripVersion.create({
      data: {
        tripId: createdTrip.id,
        versionNumber: 1,
        planJson: JSON.stringify(plan),
        diffSummary: 'Initial trip creation via Horizon AI Planner.',
        createdBy: 'ai',
      },
    });

    await prisma.trip.update({
      where: { id: createdTrip.id },
      data: { currentVersionId: initialVersion.id },
    });

    // Save Real Options
    if (plan.realOptions && plan.realOptions.length > 0) {
      for (const opt of plan.realOptions) {
        await prisma.tripOption.create({
          data: {
            tripId: createdTrip.id,
            productType: opt.productType,
            supplierReference: opt.supplierReference,
            title: opt.title,
            detailsJson: JSON.stringify(opt),
            priceInPaisa: opt.pricePaisa,
            priceBDT: opt.priceBDT,
            currency: opt.currency,
            source: opt.source,
            expiresAt: new Date(opt.expiresAt),
            isSelected: true,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      tripId: createdTrip.id,
      message: 'Trip saved to your Horizon account!',
    });
  } catch (err: any) {
    console.error('[API: POST /api/trips] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to save trip' }, { status: 500 });
  }
}
