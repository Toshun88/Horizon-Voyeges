import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { SecurityService } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, phone, reason } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email address is required' }, { status: 400 });
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    await SecurityService.logAudit({
      action: 'DATA_DELETION_REQUESTED',
      actor: 'USER',
      entityType: 'PRIVACY',
      entityId: user ? user.id : email,
      details: { email, phone, reason, requestedAt: new Date().toISOString() },
    });

    return NextResponse.json({
      success: true,
      message: 'Your personal data deletion request has been registered and will be processed within 30 days under Bangladeshi and GDPR data protection regulations.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
