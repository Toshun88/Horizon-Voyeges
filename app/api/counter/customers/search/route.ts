import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { normalizePhone } from '@/lib/auth/validators';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('phone') || searchParams.get('q') || '';

    if (!query || query.trim().length < 3) {
      return NextResponse.json({ success: true, customers: [] });
    }

    const phoneNorm = normalizePhone(query.trim());
    const searchTarget = phoneNorm.valid ? phoneNorm.e164 : query.trim();

    // Search in WalkInCustomer
    const walkIns = await prisma.walkInCustomer.findMany({
      where: {
        OR: [
          { phone: { contains: searchTarget } },
          { name: { contains: query.trim() } },
          { email: { contains: query.trim() } },
        ],
      },
      take: 10,
    });

    // Also search in User accounts
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { phone: { contains: searchTarget } },
          { email: { contains: query.trim() } },
          { name: { contains: query.trim() } },
        ],
      },
      include: {
        travelers: true,
      },
      take: 5,
    });

    // Format response
    const combined = [
      ...walkIns.map((w) => ({
        id: w.id,
        source: 'WALK_IN',
        name: w.name,
        phone: w.phone,
        email: w.email,
        gender: w.gender,
        totalBookings: w.totalBookings,
        loyaltyPoints: w.loyaltyPoints,
        marketingConsent: w.marketingConsent,
        travelers: [],
      })),
      ...users.map((u) => ({
        id: u.id,
        source: 'REGISTERED_USER',
        name: u.name,
        phone: u.phone || '',
        email: u.email || '',
        gender: 'MALE',
        totalBookings: 0,
        loyaltyPoints: u.loyaltyPoints,
        marketingConsent: u.marketingConsent,
        travelers: u.travelers.map((t) => ({
          title: t.title,
          firstName: t.firstName,
          lastName: t.lastName,
          idType: t.idType,
          idNumberMasked: t.idNumberMasked,
          gender: t.gender,
          dateOfBirth: t.dateOfBirth,
        })),
      })),
    ];

    return NextResponse.json({ success: true, customers: combined });
  } catch (error: any) {
    console.error('Error searching customers:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
