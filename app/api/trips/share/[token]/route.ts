import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token || token.length < 16) {
      return NextResponse.json({ success: false, error: 'Invalid share link' }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const trip = await prisma.trip.findFirst({
      where: {
        shareTokenHash: tokenHash,
        shareExpiresAt: { gt: new Date() },
      },
      include: {
        versions: { orderBy: { versionNumber: 'desc' }, take: 1 },
        options: true,
      },
    });

    if (!trip) {
      return NextResponse.json(
        { success: false, error: 'This shared itinerary has expired or has been revoked by the owner.' },
        { status: 404 }
      );
    }

    const plan = trip.versions[0] ? JSON.parse(trip.versions[0].planJson) : null;

    return NextResponse.json({
      success: true,
      trip: {
        id: trip.id,
        title: trip.title,
        destinationSummary: trip.destinationSummary,
        startDate: trip.startDate,
        endDate: trip.endDate,
        plan,
        options: trip.options,
        isSharedView: true,
      },
    });
  } catch (err: any) {
    console.error('[API: /api/trips/share/[token]] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to access shared trip' }, { status: 500 });
  }
}
