import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const passcode = searchParams.get('passcode');

    if (passcode !== 'horizon2026admin' && passcode !== 'admin') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const requests = await prisma.trainAssistedRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ success: true, count: requests.length, requests });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { passcode, id, bookingStatus, assignedPnr, adminNotes } = await request.json();

    if (passcode !== 'horizon2026admin' && passcode !== 'admin') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (!id || !bookingStatus) {
      return NextResponse.json({ success: false, message: 'id and bookingStatus are required' }, { status: 400 });
    }

    const updated = await prisma.trainAssistedRequest.update({
      where: { id },
      data: {
        bookingStatus,
        assignedPnr: assignedPnr || undefined,
        adminNotes: adminNotes || undefined,
        paymentStatus: bookingStatus === 'REFUNDED' ? 'REFUNDED' : undefined,
      },
    });

    return NextResponse.json({ success: true, request: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
