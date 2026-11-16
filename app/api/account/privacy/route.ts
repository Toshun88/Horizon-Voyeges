import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession, revokeAllUserSessions, clearSessionCookies } from '@/lib/auth/session';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        travelers: {
          select: {
            id: true,
            title: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            nationality: true,
            idType: true,
            idNumberMasked: true,
            relationship: true,
          },
        },
        bookings: {
          include: {
            items: true,
            invoices: true,
            receipts: true,
          },
        },
        wishlistItems: true,
        savedSearches: true,
        priceAlerts: true,
        notificationPref: true,
        consents: true,
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    await prisma.consentRecord.create({
      data: {
        userId: user.id,
        consentType: 'DATA_EXPORT',
        version: '1.0',
        granted: true,
        source: 'PRIVACY_CENTER',
      },
    });

    await logSecurityEvent({
      userId: user.id,
      action: 'DATA_EXPORT',
      details: { bookingsCount: user.bookings.length, travelersCount: user.travelers.length },
    });

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      controller: 'Horizon Voyages Limited (Bangladesh)',
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        preferredLanguage: user.preferredLanguage,
        preferredCurrency: user.preferredCurrency,
        role: user.role,
        loyaltyPoints: user.loyaltyPoints,
        createdAt: user.createdAt,
      },
      travelers: user.travelers,
      bookings: user.bookings,
      wishlist: user.wishlistItems,
      savedSearches: user.savedSearches,
      priceAlerts: user.priceAlerts,
      notificationPreferences: user.notificationPref,
      consentHistory: user.consents,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="horizon-voyages-data-${user.id.slice(0, 8)}.json"`,
      },
    });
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

    const { action = 'SCHEDULE_DELETE', confirmText } = await req.json();
    if (confirmText !== 'DELETE') {
      return NextResponse.json(
        { success: false, error: 'Please type DELETE to confirm account deletion.' },
        { status: 400 }
      );
    }

    const user = session.user;

    if (action === 'ANONYMIZE_NOW') {
      // Immediate anonymization: wipe PII & saved travelers while retaining legally required tax Booking & Invoice rows
      await prisma.$transaction([
        prisma.traveler.deleteMany({ where: { userId: user.id } }),
        prisma.wishlistItem.deleteMany({ where: { userId: user.id } }),
        prisma.savedSearch.deleteMany({ where: { userId: user.id } }),
        prisma.priceAlert.deleteMany({ where: { userId: user.id } }),
        prisma.userAddress.deleteMany({ where: { userId: user.id } }),
        prisma.account.deleteMany({ where: { userId: user.id } }),
        prisma.booking.updateMany({
          where: { userId: user.id },
          data: {
            guestName: 'Anonymized Customer',
            guestEmail: `redacted-${user.id.slice(0, 8)}@anonymized.horizonvoyages.local`,
            guestPhone: '0000000000',
          },
        }),
        prisma.user.update({
          where: { id: user.id },
          data: {
            name: 'Anonymized Traveler',
            email: null,
            phone: null,
            passwordHash: null,
            avatarUrl: null,
            totpSecretEncrypted: null,
            totpEnabled: false,
            status: 'ANONYMIZED',
            marketingConsent: false,
          },
        }),
      ]);

      await revokeAllUserSessions(user.id);

      await logSecurityEvent({
        userId: user.id,
        action: 'ACCOUNT_ANONYMIZED',
        severity: 'WARN',
      });

      const res = NextResponse.json({
        success: true,
        status: 'ANONYMIZED',
        message:
          'Your personal profile and saved travelers have been permanently anonymized. Legal tax/invoice records are retained in anonymized form.',
      });
      clearSessionCookies(res);
      return res;
    }

    // Default: Schedule deletion with 14-day grace period
    const deletionScheduledAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        status: 'DELETED_PENDING',
        deletionScheduledAt,
      },
    });

    await prisma.consentRecord.create({
      data: {
        userId: user.id,
        consentType: 'ACCOUNT_DELETION',
        version: '1.0',
        granted: true,
        source: 'PRIVACY_CENTER',
      },
    });

    await dispatchAuthNotification('ACCOUNT_DELETION_SCHEDULED', {
      locale: user.preferredLanguage === 'bn' ? 'bn' : 'en',
      recipientEmail: user.email || undefined,
      recipientPhone: user.phone || undefined,
      userName: user.name,
    });

    await revokeAllUserSessions(user.id);

    await logSecurityEvent({
      userId: user.id,
      action: 'ACCOUNT_DELETION_SCHEDULED',
      details: { deletionScheduledAt: deletionScheduledAt.toISOString() },
      severity: 'WARN',
    });

    const res = NextResponse.json({
      success: true,
      status: 'DELETED_PENDING',
      deletionScheduledAt: deletionScheduledAt.toISOString(),
      message: 'Account scheduled for deletion in 14 days. Sign in anytime before then to cancel.',
    });
    clearSessionCookies(res);
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
