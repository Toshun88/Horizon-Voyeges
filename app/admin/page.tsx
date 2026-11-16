import React from 'react';
import prisma from '@/lib/prisma';
import AdminDashboardClient from './AdminDashboardClient';

export const metadata = {
  title: 'Admin Operations Command Center | Horizon Voyages',
  description: 'Operations control panel, booking status updates, enquiries management, offers and analytics.',
};

export default async function AdminPage() {
  const [bookings, offers, packages, enquiries] = await Promise.all([
    prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        payments: true,
      },
    }),
    prisma.offer.findMany({
      orderBy: { validUntil: 'desc' },
    }),
    prisma.package.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.enquiry.findMany({
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return (
    <AdminDashboardClient
      initialBookings={bookings}
      initialOffers={offers}
      initialPackages={packages}
      initialEnquiries={enquiries}
    />
  );
}
