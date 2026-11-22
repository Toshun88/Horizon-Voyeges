import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import prisma from '@/lib/prisma';
import { decryptData } from '@/lib/crypto';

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

    // Retrieve primary or self traveler for booking autofill
    const primaryTravelerRecord =
      (await prisma.traveler.findFirst({
        where: { userId: user.id, isPrimary: true },
      })) ||
      (await prisma.traveler.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: 'asc' },
      }));

    let primaryTraveler: any = null;
    if (primaryTravelerRecord) {
      let plainId = '';
      if (primaryTravelerRecord.idNumberEncrypted) {
        try {
          plainId = decryptData(primaryTravelerRecord.idNumberEncrypted);
        } catch {
          plainId = '';
        }
      }
      primaryTraveler = {
        id: primaryTravelerRecord.id,
        title: primaryTravelerRecord.title,
        firstName: primaryTravelerRecord.firstName,
        lastName: primaryTravelerRecord.lastName,
        dateOfBirth: primaryTravelerRecord.dateOfBirth,
        gender: primaryTravelerRecord.gender,
        nationality: primaryTravelerRecord.nationality,
        idType: primaryTravelerRecord.idType,
        idNumber: plainId || '',
        nidNumber:
          (primaryTravelerRecord.idType === 'NID' ? plainId : '') ||
          (primaryTravelerRecord.nidNumber && !primaryTravelerRecord.nidNumber.includes('*')
            ? primaryTravelerRecord.nidNumber
            : plainId) ||
          '',
        passportNumber:
          (primaryTravelerRecord.idType === 'PASSPORT' ? plainId : '') ||
          (primaryTravelerRecord.passportNumber && !primaryTravelerRecord.passportNumber.includes('*')
            ? primaryTravelerRecord.passportNumber
            : plainId) ||
          '',
        idNumberMasked: primaryTravelerRecord.idNumberMasked,
        passportExpiry: primaryTravelerRecord.passportExpiry,
        email: primaryTravelerRecord.email || user.email,
        phone: primaryTravelerRecord.phone || user.phone,
      };
    }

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
          gender: user.gender || primaryTraveler?.gender || null,
          dateOfBirth: user.dateOfBirth || primaryTraveler?.dateOfBirth || null,
          nationality: user.nationality || primaryTraveler?.nationality || 'Bangladeshi',
          address: user.address || null,
          primaryTraveler,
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
