import React from 'react';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import HolidayDetailClient from './HolidayDetailClient';
import type { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await prisma.package.findUnique({
    where: { slug },
  });

  if (!pkg) {
    return { title: 'Package Not Found | Horizon Voyages' };
  }

  return {
    title: `${pkg.title} | Horizon Voyages Tour Packages`,
    description: pkg.description,
    openGraph: {
      title: pkg.title,
      description: pkg.description,
      images: [pkg.mainImage],
    },
  };
}

export default async function HolidayDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pkg = await prisma.package.findUnique({
    where: { slug },
  });

  if (!pkg) {
    notFound();
  }

  return <HolidayDetailClient pkg={pkg} />;
}
