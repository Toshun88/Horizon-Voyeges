import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    // 1. Public retrieval by token
    if (token) {
      const link = await prisma.paymentLink.findUnique({
        where: { linkToken: token },
        include: { booking: true },
      });

      if (!link) {
        return NextResponse.json({ success: false, error: 'Payment link not found' }, { status: 404 });
      }

      // Check expiry
      if (link.status === 'ACTIVE' && new Date() > new Date(link.expiresAt)) {
        await prisma.paymentLink.update({
          where: { id: link.id },
          data: { status: 'EXPIRED' },
        });
        return NextResponse.json({
          success: true,
          link: { ...link, status: 'EXPIRED' },
        });
      }

      return NextResponse.json({ success: true, link });
    }

    // 2. Staff/Admin listing
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN', 'AGENT'].includes(session.user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const links = await prisma.paymentLink.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { booking: true },
    });

    return NextResponse.json({ success: true, links });
  } catch (error: any) {
    console.error('PaymentLink GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN', 'AGENT'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Staff, Admin or Agent role required to generate payment links' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      title,
      description,
      amountBDT,
      currency = 'BDT',
      customerName,
      customerEmail,
      customerPhone,
      bookingId,
      expiryHours = 24,
    } = body;

    if (!amountBDT || amountBDT <= 0) {
      return NextResponse.json({ success: false, error: 'Valid amount is required' }, { status: 400 });
    }

    if (!customerName || !customerPhone) {
      return NextResponse.json(
        { success: false, error: 'Customer name and phone number are required' },
        { status: 400 }
      );
    }

    const config = getServerConfig();
    const token = `pl_${crypto.randomBytes(16).toString('hex')}`;
    const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
    const amountPaisa = Math.round(amountBDT * 100);

    const paymentLink = await prisma.paymentLink.create({
      data: {
        linkToken: token,
        title: title || 'Custom Horizon Voyages Service Invoice',
        description: description || null,
        amountPaisa,
        currency,
        customerName: customerName.trim(),
        customerEmail: (customerEmail || 'traveler@horizonvoyages.com').trim().toLowerCase(),
        customerPhone: customerPhone.trim(),
        status: 'ACTIVE',
        bookingId: bookingId || null,
        expiresAt,
        createdByUserId: session.userId,
      },
      include: {
        booking: true,
      },
    });

    const payUrl = `${config.APP_BASE_URL}/pay/${token}`;

    return NextResponse.json({
      success: true,
      link: paymentLink,
      payUrl,
    });
  } catch (error: any) {
    console.error('PaymentLink POST error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
