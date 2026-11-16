import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { normalizeEmail, normalizePhone } from '@/lib/auth/validators';
import { verifyOtpCode } from '@/lib/auth/otp';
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
        notificationPref: true,
        addresses: true,
        coupons: { orderBy: { createdAt: 'desc' } },
        wishlistItems: { orderBy: { createdAt: 'desc' } },
        savedSearches: { orderBy: { createdAt: 'desc' } },
        priceAlerts: { orderBy: { createdAt: 'desc' } },
        consents: { orderBy: { createdAt: 'desc' }, take: 20 },
        agentProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerifiedAt: user.emailVerifiedAt,
        phone: user.phone,
        phoneVerifiedAt: user.phoneVerifiedAt,
        avatarUrl: user.avatarUrl,
        preferredLanguage: user.preferredLanguage,
        preferredCurrency: user.preferredCurrency,
        dateFormat: user.dateFormat,
        role: user.role,
        status: user.status,
        totpEnabled: user.totpEnabled,
        marketingConsent: user.marketingConsent,
        loyaltyPoints: user.loyaltyPoints,
        referralCode: user.referralCode,
        createdAt: user.createdAt,
        notificationPref: user.notificationPref,
        addresses: user.addresses,
        coupons: user.coupons,
        wishlistItems: user.wishlistItems,
        savedSearches: user.savedSearches,
        priceAlerts: user.priceAlerts,
        consents: user.consents,
        agentProfile: user.agentProfile,
        gender: user.gender,
        dateOfBirth: user.dateOfBirth,
        nationality: user.nationality,
        address: user.address,
        emergencyContactName: user.emergencyContactName,
        emergencyContactPhone: user.emergencyContactPhone,
        billingName: user.billingName,
        billingAddress: user.billingAddress,
        billingBusinessName: user.billingBusinessName,
        billingBinVat: user.billingBinVat,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      avatarUrl,
      preferredLanguage,
      preferredCurrency,
      dateFormat,
      gender,
      dateOfBirth,
      nationality,
      address,
      emergencyContactName,
      emergencyContactPhone,
      billingName,
      billingAddress,
      billingBusinessName,
      billingBinVat,
      newEmail,
      newPhone,
      countryCode = '+880',
      otpCode,
      notificationPref,
      wishlistAction,
      priceAlertAction,
    } = body;

    // Handle Wishlist add/remove
    if (wishlistAction) {
      if (wishlistAction.type === 'ADD') {
        await prisma.wishlistItem.upsert({
          where: {
            userId_itemType_itemSlug: {
              userId: session.userId,
              itemType: wishlistAction.itemType || 'HOTEL',
              itemSlug: wishlistAction.itemSlug,
            },
          },
          update: { itemTitle: wishlistAction.itemTitle },
          create: {
            userId: session.userId,
            itemType: wishlistAction.itemType || 'HOTEL',
            itemSlug: wishlistAction.itemSlug,
            itemTitle: wishlistAction.itemTitle || wishlistAction.itemSlug,
          },
        });
      } else if (wishlistAction.type === 'REMOVE') {
        await prisma.wishlistItem.deleteMany({
          where: { userId: session.userId, itemSlug: wishlistAction.itemSlug },
        });
      }
      return NextResponse.json({ success: true });
    }

    // Handle Price Alert add/delete
    if (priceAlertAction) {
      if (priceAlertAction.type === 'CREATE') {
        await prisma.priceAlert.create({
          data: {
            userId: session.userId,
            productType: priceAlertAction.productType || 'FLIGHT',
            routeOrSlug: priceAlertAction.routeOrSlug,
            targetPriceBDT: Number(priceAlertAction.targetPriceBDT) || 4000,
          },
        });
      } else if (priceAlertAction.type === 'DELETE' && priceAlertAction.id) {
        await prisma.priceAlert.deleteMany({
          where: { id: priceAlertAction.id, userId: session.userId },
        });
      }
      return NextResponse.json({ success: true });
    }

    // Handle Email or Phone change (Requires OTP verification of new value)
    if (newEmail || newPhone) {
      if (!otpCode) {
        return NextResponse.json(
          { success: false, error: 'Verification code is required to change email or phone.' },
          { status: 400 }
        );
      }

      if (newEmail) {
        const normalized = normalizeEmail(newEmail);
        const otpRes = await verifyOtpCode({
          target: normalized,
          purpose: 'VERIFY_EMAIL',
          code: otpCode,
        });
        if (!otpRes.valid) {
          return NextResponse.json({ success: false, error: 'Invalid verification code.' }, { status: 400 });
        }

        await prisma.user.update({
          where: { id: session.userId },
          data: { email: normalized, emailVerifiedAt: new Date() },
        });
        await logSecurityEvent({
          userId: session.userId,
          action: 'EMAIL_CHANGED',
          details: { newEmail: normalized },
        });
      }

      if (newPhone) {
        const phoneRes = normalizePhone(newPhone, countryCode);
        if (!phoneRes.valid) {
          return NextResponse.json({ success: false, error: phoneRes.error }, { status: 400 });
        }
        const otpRes = await verifyOtpCode({
          target: phoneRes.e164,
          purpose: 'VERIFY_PHONE',
          code: otpCode,
        });
        if (!otpRes.valid) {
          return NextResponse.json({ success: false, error: 'Invalid verification code.' }, { status: 400 });
        }

        await prisma.user.update({
          where: { id: session.userId },
          data: { phone: phoneRes.e164, phoneVerifiedAt: new Date() },
        });
        await logSecurityEvent({
          userId: session.userId,
          action: 'PHONE_CHANGED',
          details: { newPhoneMasked: phoneRes.e164.slice(0, 6) + '****' },
        });
      }

      await dispatchAuthNotification('CONTACT_CHANGED', {
        locale: session.user.preferredLanguage === 'bn' ? 'bn' : 'en',
        recipientEmail: session.user.email || undefined,
        recipientPhone: session.user.phone || undefined,
        userName: session.user.name,
      });
    }

    // Update general profile fields
    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: {
        ...(name ? { name: name.trim() } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
        ...(preferredLanguage ? { preferredLanguage } : {}),
        ...(preferredCurrency ? { preferredCurrency } : {}),
        ...(dateFormat ? { dateFormat } : {}),
        ...(gender !== undefined ? { gender } : {}),
        ...(dateOfBirth !== undefined ? { dateOfBirth } : {}),
        ...(nationality !== undefined ? { nationality } : {}),
        ...(address !== undefined ? { address } : {}),
        ...(emergencyContactName !== undefined ? { emergencyContactName } : {}),
        ...(emergencyContactPhone !== undefined ? { emergencyContactPhone } : {}),
        ...(billingName !== undefined ? { billingName } : {}),
        ...(billingAddress !== undefined ? { billingAddress } : {}),
        ...(billingBusinessName !== undefined ? { billingBusinessName } : {}),
        ...(billingBinVat !== undefined ? { billingBinVat } : {}),
      },
    });

    // Auto-sync primary SELF traveler with user profile
    const fullName = (updatedUser.name || '').trim();
    if (fullName) {
      const nameParts = fullName.split(/\s+/);
      const firstName = nameParts[0] || 'Traveler';
      const lastName = nameParts.slice(1).join(' ') || firstName;
      const selfTraveler = await prisma.traveler.findFirst({
        where: { userId: session.userId, relationship: 'SELF' },
      });

      if (selfTraveler) {
        await prisma.traveler.update({
          where: { id: selfTraveler.id },
          data: {
            firstName,
            lastName,
            fullNameOnId: fullName.toUpperCase(),
            ...(updatedUser.gender ? { gender: updatedUser.gender } : {}),
            ...(updatedUser.dateOfBirth ? { dateOfBirth: updatedUser.dateOfBirth } : {}),
            ...(updatedUser.nationality ? { nationality: updatedUser.nationality } : {}),
            ...(updatedUser.email ? { email: updatedUser.email } : {}),
            ...(updatedUser.phone ? { phone: updatedUser.phone } : {}),
            isPrimary: true,
            isDefault: true,
          },
        });
      } else {
        await prisma.traveler.create({
          data: {
            userId: session.userId,
            title: updatedUser.gender === 'FEMALE' ? 'MS' : 'MR',
            firstName,
            lastName,
            fullNameOnId: fullName.toUpperCase(),
            dateOfBirth: updatedUser.dateOfBirth || '1990-01-01',
            gender: updatedUser.gender || 'MALE',
            nationality: updatedUser.nationality || 'Bangladeshi',
            idType: 'NID',
            relationship: 'SELF',
            email: updatedUser.email,
            phone: updatedUser.phone,
            isPrimary: true,
            isDefault: true,
          },
        });
      }
    }

    if (notificationPref) {
      await prisma.notificationPreference.upsert({
        where: { userId: session.userId },
        update: {
          // Booking updates are required and always remain true
          bookingUpdatesEmail: true,
          bookingUpdatesSms: true,
          bookingUpdatesWhatsapp: Boolean(notificationPref.bookingUpdatesWhatsapp ?? true),
          tripRemindersEmail: Boolean(notificationPref.tripRemindersEmail ?? true),
          tripRemindersSms: Boolean(notificationPref.tripRemindersSms ?? true),
          tripRemindersWhatsapp: Boolean(notificationPref.tripRemindersWhatsapp ?? false),
          offersEmail: Boolean(notificationPref.offersEmail ?? false),
          offersSms: Boolean(notificationPref.offersSms ?? false),
          offersWhatsapp: Boolean(notificationPref.offersWhatsapp ?? false),
          newsletterEmail: Boolean(notificationPref.newsletterEmail ?? false),
        },
        create: {
          userId: session.userId,
          bookingUpdatesEmail: true,
          bookingUpdatesSms: true,
          bookingUpdatesWhatsapp: Boolean(notificationPref.bookingUpdatesWhatsapp ?? true),
          tripRemindersEmail: Boolean(notificationPref.tripRemindersEmail ?? true),
          tripRemindersSms: Boolean(notificationPref.tripRemindersSms ?? true),
          tripRemindersWhatsapp: Boolean(notificationPref.tripRemindersWhatsapp ?? false),
          offersEmail: Boolean(notificationPref.offersEmail ?? false),
          offersSms: Boolean(notificationPref.offersSms ?? false),
          offersWhatsapp: Boolean(notificationPref.offersWhatsapp ?? false),
          newsletterEmail: Boolean(notificationPref.newsletterEmail ?? false),
        },
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        preferredLanguage: updatedUser.preferredLanguage,
        preferredCurrency: updatedUser.preferredCurrency,
        dateFormat: updatedUser.dateFormat,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
