import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { z } from 'zod';

const PatchTripSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  status: z.enum(['DRAFT', 'SAVED', 'BOOKED', 'ARCHIVED']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();

    const trip = await prisma.trip.findUnique({
      where: { id },
      include: {
        versions: { orderBy: { versionNumber: 'desc' } },
        options: { include: { votes: true } },
        collaborators: true,
        votes: true,
        priceAlerts: true,
      },
    });

    if (!trip) {
      return NextResponse.json({ success: false, error: 'Trip not found' }, { status: 404 });
    }

    // Ownership or collaborator check
    const isOwner = session?.userId && trip.userId === session.userId;
    const isCollaborator = session?.user?.email && trip.collaborators.some((c) => c.email === session.user?.email);

    if (!isOwner && !isCollaborator) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized to view this private trip.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      trip,
      isOwner,
    });
  } catch (err: any) {
    console.error('[API: GET /api/trips/[id]] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to retrieve trip' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();

    if (!session || !session.userId) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const trip = await prisma.trip.findUnique({ where: { id } });
    if (!trip || trip.userId !== session.userId) {
      return NextResponse.json({ success: false, error: 'Trip not found or unauthorized' }, { status: 404 });
    }

    const body = await req.json();
    const parseResult = PatchTripSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json({ success: false, error: 'Invalid update parameters' }, { status: 400 });
    }

    const updated = await prisma.trip.update({
      where: { id },
      data: parseResult.data,
    });

    return NextResponse.json({
      success: true,
      trip: updated,
      message: 'Trip updated successfully.',
    });
  } catch (err: any) {
    console.error('[API: PATCH /api/trips/[id]] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to update trip' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();

    if (!session || !session.userId) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const trip = await prisma.trip.findUnique({ where: { id } });
    if (!trip || trip.userId !== session.userId) {
      return NextResponse.json({ success: false, error: 'Trip not found or unauthorized' }, { status: 404 });
    }

    await prisma.trip.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: 'Trip deleted successfully.',
    });
  } catch (err: any) {
    console.error('[API: DELETE /api/trips/[id]] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to delete trip' }, { status: 500 });
  }
}
