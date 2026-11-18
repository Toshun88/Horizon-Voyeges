import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import crypto from 'crypto';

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

    const trip = await prisma.trip.findUnique({ where: { id } });
    if (!trip || trip.userId !== session.userId) {
      return NextResponse.json({ success: false, error: 'Trip not found or unauthorized' }, { status: 404 });
    }

    // Generate random unguessable token
    const token = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days validity

    await prisma.trip.update({
      where: { id },
      data: {
        shareTokenHash: tokenHash,
        shareExpiresAt: expiresAt,
      },
    });

    return NextResponse.json({
      success: true,
      shareToken: token,
      shareUrl: `/trips/share/${token}`,
      expiresAt: expiresAt.toISOString(),
      message: 'Share link created. Anyone with this link can view a read-only copy of your trip.',
    });
  } catch (err: any) {
    console.error('[API: POST /api/trips/[id]/share] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to create share link' }, { status: 500 });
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

    await prisma.trip.update({
      where: { id },
      data: {
        shareTokenHash: null,
        shareExpiresAt: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Share link revoked. The trip is now strictly private.',
    });
  } catch (err: any) {
    console.error('[API: DELETE /api/trips/[id]/share] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to revoke share link' }, { status: 500 });
  }
}
