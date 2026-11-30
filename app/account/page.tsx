import React from 'react';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import AccountDashboardClient from './AccountDashboardClient';

export const metadata = {
  title: 'My Account, Bookings, Travelers & Security | Horizon Voyages',
  description:
    'Manage your flight tickets, hotel reservations, train & bus bookings, saved travelers, 2FA security, and privacy settings.',
};

export default async function AccountPage() {
  const session = await getCurrentSession();

  if (!session || !session.user) {
    return <AccountDashboardClient initialBookings={[]} initialServerUser={null} />;
  }

  // Strictly fetch ONLY bookings belonging to the authenticated user
  const bookings = await prisma.booking.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      items: true,
      payments: true,
      passengers: {
        select: {
          title: true,
          firstName: true,
          lastName: true,
          idNumberMasked: true,
          seatNumber: true,
          ticketNumber: true,
        },
      },
      invoices: true,
      receipts: true,
      tickets: { include: { documents: { where: { isCurrent: true } } } },
      refunds: true,
    },
  });

  return (
    <AccountDashboardClient
      initialBookings={bookings}
      initialServerUser={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        phone: session.user.phone,
        role: session.user.role as any,
        emailVerified: !!session.user.emailVerifiedAt,
        phoneVerified: !!session.user.phoneVerifiedAt,
        totpEnabled: session.user.totpEnabled,
        preferredLanguage: session.user.preferredLanguage,
        preferredCurrency: session.user.preferredCurrency,
        loyaltyPoints: session.user.loyaltyPoints,
        referralCode: session.user.referralCode,
      }}
    />
  );
}
