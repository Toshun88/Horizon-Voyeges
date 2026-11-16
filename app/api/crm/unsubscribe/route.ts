import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ success: false, error: 'Unsubscribe token is required' }, { status: 400 });
    }

    const customer = await prisma.customer.findUnique({
      where: { unsubscribeToken: token },
    });

    if (!customer) {
      return NextResponse.json({ success: false, error: 'Invalid or expired unsubscribe link' }, { status: 404 });
    }

    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        consentMarketing: false,
        consentMarketingAt: new Date(),
        consentSource: 'ONE_CLICK_UNSUBSCRIBE',
      },
    });

    // Log compliance audit event
    await prisma.auditLog.create({
      data: {
        action: 'MARKETING_UNSUBSCRIBE',
        actor: 'USER',
        entityType: 'CUSTOMER',
        entityId: customer.id,
        severity: 'INFO',
        detailsJson: JSON.stringify({
          customerId: customer.id,
          name: customer.name,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'You have been successfully unsubscribed from marketing and promotional communications.',
    });
  } catch (error: any) {
    console.error('Error handling unsubscribe:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
