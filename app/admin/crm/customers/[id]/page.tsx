import React from 'react';
import Customer360Client from './Customer360Client';

export const metadata = {
  title: '360° Customer Profile | Horizon Voyages CRM',
  description: 'Unified customer dossier, booking history, lifetime travel value, and compliance audit trail.',
};

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Customer360Client customerId={id} />;
}
