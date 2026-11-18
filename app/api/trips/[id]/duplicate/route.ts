import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();

    if (!session || !session.userId) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const original = await prisma.trip.findUnique({
      where: { id },
      include: {
        versions: { orderBy: { versionNumber: 'desc' }, take: 1 },
        options: true,
      },
    });

    if (!original || original.userId !== session.userId) {
      return NextResponse.json({ success: false, error: 'Original trip not found or unauthorized' }, { status: 404 });
    }

    const duplicated = await prisma.trip.create({
      data: {
        userId: session.userId,
        title: `${original.title} (Copy)`,
        status: 'SAVED',
        destinationSummary: original.destinationSummary,
        startDate: original.startDate,
        endDate: original.endDate,
        travelersJson: original.travelersJson,
        budgetMin: original.budgetMin,
        budgetMax: original.budgetMax,
        currency: original.currency,
      },
    });

    if (original.versions[0]) {
      const v = await prisma.tripVersion.create({
        data: {
          tripId: duplicated.id,
          versionNumber: 1,
          planJson: original.versions[0].planJson,
          diffSummary: `Duplicated from "${original.title}".`,
          createdBy: 'user',
        },
      });
      await prisma.trip.update({
        where: { id: duplicated.id },
        data: { currentVersionId: v.id },
      });
    }

    for (const opt of original.options) {
      await prisma.tripOption.create({
        data: {
          tripId: duplicated.id,
          productType: opt.productType,
          supplierReference: opt.supplierReference,
          title: opt.title,
          detailsJson: opt.detailsJson,
          priceInPaisa: opt.priceInPaisa,
          priceBDT: opt.priceBDT,
          currency: opt.currency,
          source: opt.source,
          expiresAt: opt.expiresAt,
          isSelected: opt.isSelected,
        },
      });
    }

    return NextResponse.json({
      success: true,
      tripId: duplicated.id,
      message: 'Trip duplicated successfully.',
    });
  } catch (err: any) {
    console.error('[API: /api/trips/[id]/duplicate] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to duplicate trip' }, { status: 500 });
  }
}
