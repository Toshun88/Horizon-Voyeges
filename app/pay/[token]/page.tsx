import React from 'react';
import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { PaymentLinkClient } from './PaymentLinkClient';

export const metadata = {
  title: 'Secure Payment Request | Horizon Voyages',
  description: 'Official SSLCommerz encrypted checkout for Horizon Voyages travel bookings and services.',
};

export default async function PaymentLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!token) {
    notFound();
  }

  const link = await prisma.paymentLink.findUnique({
    where: { linkToken: token },
    include: { booking: true },
  });

  if (!link) {
    notFound();
  }

  return <PaymentLinkClient link={link} />;
}
