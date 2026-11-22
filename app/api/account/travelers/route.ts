import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { travelerSchema } from '@/lib/auth/validators';
import { encryptData, decryptData, maskIdNumber } from '@/lib/crypto';
import { logSecurityEvent } from '@/lib/auth/audit';

function checkPassportExpiryWarning(passportExpiry: string | null | undefined): {
  isExpiringSoon: boolean;
  isExpired: boolean;
  daysRemaining: number | null;
} {
  if (!passportExpiry) return { isExpiringSoon: false, isExpired: false, daysRemaining: null };
  const expTime = new Date(passportExpiry).getTime();
  if (isNaN(expTime)) return { isExpiringSoon: false, isExpired: false, daysRemaining: null };
  const daysRemaining = Math.floor((expTime - Date.now()) / (1000 * 60 * 60 * 24));
  return {
    isExpired: daysRemaining < 0,
    isExpiringSoon: daysRemaining >= 0 && daysRemaining < 180, // 6-month international rule
    daysRemaining,
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const travelers = await prisma.traveler.findMany({
      where: { userId: session.userId },
      orderBy: [{ isDefault: 'desc' }, { isPrimary: 'desc' }, { createdAt: 'asc' }],
    });

    const sanitized = travelers.map((t) => {
      const expiryCheck = checkPassportExpiryWarning(t.passportExpiry);
      let plainId = '';
      if (t.idNumberEncrypted) {
        try {
          plainId = decryptData(t.idNumberEncrypted);
        } catch {
          plainId = '';
        }
      }
      return {
        id: t.id,
        title: t.title,
        firstName: t.firstName,
        lastName: t.lastName,
        fullNameOnId: t.fullNameOnId || `${t.firstName} ${t.lastName}`.toUpperCase(),
        dateOfBirth: t.dateOfBirth,
        gender: t.gender,
        nationality: t.nationality,
        idType: t.idType,
        idNumber: plainId || '',
        nidNumber: (t.idType === 'NID' ? plainId : '') || (t.nidNumber && !t.nidNumber.includes('*') ? t.nidNumber : plainId) || '',
        passportNumber: (t.idType === 'PASSPORT' ? plainId : '') || (t.passportNumber && !t.passportNumber.includes('*') ? t.passportNumber : plainId) || '',
        idNumberMasked: t.idNumberMasked || maskIdNumber(plainId || t.nidNumber || t.passportNumber || '0000'),
        passportIssueDate: t.passportIssueDate,
        passportExpiry: t.passportExpiry,
        passportExpiryWarning: expiryCheck,
        issuingCountry: t.issuingCountry,
        email: t.email,
        phone: t.phone,
        mealPreference: t.mealPreference,
        seatPreference: t.seatPreference,
        frequentFlyerAirline: t.frequentFlyerAirline,
        frequentFlyerNumber: t.frequentFlyerNumber,
        relationship: t.relationship,
        isDefault: t.isDefault,
        isPrimary: t.isPrimary,
      };
    });

    return NextResponse.json({ success: true, travelers: sanitized });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = travelerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const masked = maskIdNumber(data.idNumber);
    const encryptedId = encryptData(data.idNumber);
    const idHash = crypto.createHash('sha256').update(data.idNumber.trim()).digest('hex');
    const encryptedBlob = encryptData(
      JSON.stringify({
        idType: data.idType,
        idNumber: data.idNumber,
        dateOfBirth: data.dateOfBirth,
        passportIssueDate: data.passportIssueDate,
        issuingCountry: data.issuingCountry,
      })
    );

    if (data.isDefault) {
      await prisma.traveler.updateMany({
        where: { userId: session.userId },
        data: { isDefault: false },
      });
    }

    let traveler;
    if (body.id) {
      // Ensure ownership before updating (IDOR prevention)
      const existing = await prisma.traveler.findFirst({
        where: { id: body.id, userId: session.userId },
      });
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Traveler not found' }, { status: 404 });
      }

      traveler = await prisma.traveler.update({
        where: { id: existing.id },
        data: {
          title: data.title,
          firstName: data.firstName,
          lastName: data.lastName,
          fullNameOnId: `${data.firstName} ${data.lastName}`.toUpperCase(),
          dateOfBirth: data.dateOfBirth,
          gender: data.gender,
          nationality: data.nationality,
          idType: data.idType,
          idNumberEncrypted: encryptedId,
          idNumberMasked: masked,
          idNumberHash: idHash,
          passportNumber: data.idType === 'PASSPORT' ? masked : null,
          passportIssueDate: data.passportIssueDate || null,
          passportExpiry: data.passportExpiry || null,
          issuingCountry: data.issuingCountry || null,
          email: data.email || null,
          phone: data.phone || null,
          mealPreference: data.mealPreference || null,
          seatPreference: data.seatPreference || null,
          nidNumber: data.idType === 'NID' ? masked : null,
          encryptedData: encryptedBlob,
          frequentFlyerAirline: data.frequentFlyerAirline || null,
          frequentFlyerNumber: data.frequentFlyerNumber || null,
          relationship: data.relationship,
          isDefault: data.isDefault,
          isPrimary: data.isPrimary ?? existing.isPrimary,
        },
      });
    } else {
      // Enforce maximum 30 saved travelers limit
      const currentCount = await prisma.traveler.count({
        where: { userId: session.userId },
      });
      if (currentCount >= 30) {
        return NextResponse.json(
          { success: false, error: 'Maximum limit of 30 saved travelers reached' },
          { status: 400 }
        );
      }

      // Check duplicate ID hash to prevent redundant records
      const duplicate = await prisma.traveler.findFirst({
        where: { userId: session.userId, idNumberHash: idHash },
      });
      if (duplicate) {
        return NextResponse.json({
          success: true,
          traveler: {
            id: duplicate.id,
            firstName: duplicate.firstName,
            lastName: duplicate.lastName,
            idType: duplicate.idType,
            idNumberMasked: duplicate.idNumberMasked,
          },
          message: 'Traveler already exists in your saved travelers',
        });
      }

      traveler = await prisma.traveler.create({
        data: {
          userId: session.userId,
          title: data.title,
          firstName: data.firstName,
          lastName: data.lastName,
          fullNameOnId: `${data.firstName} ${data.lastName}`.toUpperCase(),
          dateOfBirth: data.dateOfBirth,
          gender: data.gender,
          nationality: data.nationality,
          idType: data.idType,
          idNumberEncrypted: encryptedId,
          idNumberMasked: masked,
          idNumberHash: idHash,
          passportNumber: data.idType === 'PASSPORT' ? masked : null,
          passportIssueDate: data.passportIssueDate || null,
          passportExpiry: data.passportExpiry || null,
          issuingCountry: data.issuingCountry || null,
          email: data.email || null,
          phone: data.phone || null,
          mealPreference: data.mealPreference || null,
          seatPreference: data.seatPreference || null,
          nidNumber: data.idType === 'NID' ? masked : null,
          encryptedData: encryptedBlob,
          frequentFlyerAirline: data.frequentFlyerAirline || null,
          frequentFlyerNumber: data.frequentFlyerNumber || null,
          relationship: data.relationship,
          isDefault: data.isDefault,
          isPrimary: data.isPrimary ?? false,
        },
      });
    }

    return NextResponse.json({
      success: true,
      traveler: {
        id: traveler.id,
        firstName: traveler.firstName,
        lastName: traveler.lastName,
        idType: traveler.idType,
        idNumberMasked: traveler.idNumberMasked,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    // Require verified account and recent re-authentication to reveal encrypted ID numbers
    const isVerified = !!(session.user.emailVerifiedAt || session.user.phoneVerifiedAt);
    if (!isVerified) {
      return NextResponse.json(
        { success: false, error: 'Please verify your email or phone before viewing unmasked ID numbers.' },
        { status: 403 }
      );
    }

    const recentReauth =
      session.reauthenticatedAt &&
      Date.now() - session.reauthenticatedAt.getTime() < 15 * 60 * 1000;

    if (!recentReauth) {
      return NextResponse.json(
        {
          success: false,
          requiresReauth: true,
          error: 'Please re-enter your password or OTP to reveal full ID numbers.',
        },
        { status: 403 }
      );
    }

    const { travelerId } = await req.json();
    const traveler = await prisma.traveler.findFirst({
      where: { id: travelerId, userId: session.userId },
    });

    if (!traveler || !traveler.idNumberEncrypted) {
      return NextResponse.json({ success: false, error: 'Traveler not found' }, { status: 404 });
    }

    const plainIdNumber = decryptData(traveler.idNumberEncrypted);

    await logSecurityEvent({
      userId: session.userId,
      action: 'PII_ACCESS',
      entityType: 'TRAVELER',
      entityId: traveler.id,
      details: { idType: traveler.idType, purpose: 'USER_REVEAL_OR_CHECKOUT' },
    });

    return NextResponse.json({
      success: true,
      travelerId: traveler.id,
      idType: traveler.idType,
      idNumber: plainIdNumber,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Traveler ID required' }, { status: 400 });
    }

    const deleted = await prisma.traveler.deleteMany({
      where: { id, userId: session.userId },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ success: false, error: 'Traveler not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
