import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { normalizeEmail, normalizePhone } from '@/lib/auth/validators';
import { hashPassword } from '@/lib/auth/password';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user || (session.user.role !== 'AGENT' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ success: false, error: 'Agent access required' }, { status: 403 });
    }

    const agentProfile = await prisma.agentProfile.findUnique({
      where: { userId: session.userId },
    });

    const bookings = await prisma.booking.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { items: true, payments: true },
    });

    return NextResponse.json({
      success: true,
      agentProfile,
      bookings,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      agencyName,
      tradeLicenseNo,
      civilAviationNo,
      contactPerson,
      businessEmail,
      businessPhone,
      businessAddress,
      password,
    } = body;

    if (!agencyName || !tradeLicenseNo || !contactPerson || !businessEmail || !businessPhone) {
      return NextResponse.json(
        { success: false, error: 'All mandatory agency fields are required.' },
        { status: 400 }
      );
    }

    const email = normalizeEmail(businessEmail);
    const phoneRes = normalizePhone(businessPhone, '+880');
    if (!phoneRes.valid) {
      return NextResponse.json({ success: false, error: phoneRes.error }, { status: 400 });
    }

    const session = await getCurrentSession(req);
    let userId = session?.userId;

    if (!userId) {
      const existing = await prisma.user.findFirst({
        where: { OR: [{ email }, { phone: phoneRes.e164 }] },
      });

      if (existing) {
        userId = existing.id;
      } else {
        const created = await prisma.user.create({
          data: {
            name: contactPerson,
            email,
            phone: phoneRes.e164,
            passwordHash: password ? hashPassword(password) : null,
            role: 'CUSTOMER', // Upgraded to AGENT upon admin approval
            status: 'ACTIVE',
            termsAcceptedAt: new Date(),
          },
        });
        userId = created.id;
      }
    }

    const profile = await prisma.agentProfile.upsert({
      where: { userId },
      update: {
        agencyName,
        tradeLicenseNo,
        civilAviationNo: civilAviationNo || null,
        contactPerson,
        businessPhone: phoneRes.e164,
        businessAddress: businessAddress || 'Dhaka, Bangladesh',
      },
      create: {
        userId,
        agencyName,
        tradeLicenseNo,
        civilAviationNo: civilAviationNo || null,
        contactPerson,
        businessPhone: phoneRes.e164,
        businessAddress: businessAddress || 'Dhaka, Bangladesh',
        approvalStatus: 'PENDING',
      },
    });

    await logSecurityEvent({
      userId,
      action: 'AGENT_APPLICATION',
      entityType: 'AGENT',
      entityId: profile.id,
      details: { agencyName, tradeLicenseNo },
    });

    return NextResponse.json({
      success: true,
      message: 'B2B Agent application submitted for admin verification.',
      agentProfile: profile,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
