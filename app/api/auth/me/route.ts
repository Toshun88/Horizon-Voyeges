import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import prisma from '@/lib/prisma';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private, max-age=0',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ authenticated: false, user: null }, { headers: NO_CACHE_HEADERS });
    }

    const user = session.user;
    const unlinkedGuestBookingsCount = await prisma.booking.count({
      where: {
        userId: null,
        OR: [
          ...(user.email ? [{ guestEmail: user.email }] : []),
          ...(user.phone ? [{ guestPhone: user.phone }] : []),
        ],
      },
    });

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          emailVerified: !!user.emailVerifiedAt,
          phoneVerified: !!user.phoneVerifiedAt,
          totpEnabled: user.totpEnabled,
          preferredLanguage: user.preferredLanguage,
          preferredCurrency: user.preferredCurrency,
          loyaltyPoints: user.loyaltyPoints,
          referralCode: user.referralCode,
        },
        session: {
          id: session.id,
          deviceName: session.deviceName,
          twoFactorVerified: session.twoFactorVerified,
          reauthenticatedRecently:
            session.reauthenticatedAt &&
            Date.now() - session.reauthenticatedAt.getTime() < 15 * 60 * 1000,
        },
        unlinkedGuestBookingsCount,
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch {
    return NextResponse.json({ authenticated: false, user: null }, { headers: NO_CACHE_HEADERS });
  }
}
