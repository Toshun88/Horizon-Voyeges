import React from 'react';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import HotelDetailClient from './HotelDetailClient';
import type { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hotel = await prisma.hotel.findUnique({
    where: { slug },
  });

  if (!hotel) {
    return { title: 'Hotel Not Found | Horizon Voyages' };
  }

  return {
    title: `${hotel.name} - Deals, Rooms & Booking | Horizon Voyages`,
    description: `Book your stay at ${hotel.name} in ${hotel.city}, Bangladesh. ${hotel.starRating}-Star luxury, free breakfast, best rate guarantee.`,
    openGraph: {
      title: `${hotel.name} | Horizon Voyages`,
      description: hotel.description,
      images: [hotel.mainImage],
    },
  };
}

export default async function HotelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hotel = await prisma.hotel.findUnique({
    where: { slug },
    include: { rooms: true },
  });

  if (!hotel) {
    notFound();
  }

  const formattedHotel = {
    id: hotel.id,
    name: hotel.name,
    slug: hotel.slug,
    starRating: hotel.starRating,
    guestRating: hotel.guestRating,
    reviewCount: hotel.reviewCount,
    location: hotel.location,
    city: hotel.city,
    area: hotel.area,
    address: hotel.address,
    description: hotel.description,
    mainImage: hotel.mainImage,
    images: JSON.parse(hotel.images || '[]'),
    amenities: JSON.parse(hotel.amenities || '[]'),
    startingPrice: hotel.startingPrice,
    originalPrice: Math.round(hotel.startingPrice * 1.25),
    featured: hotel.featured,
    rooms: hotel.rooms.map((r) => ({
      id: r.id,
      hotelId: r.hotelId,
      name: r.name,
      bedType: r.bedType,
      maxOccupancy: r.maxOccupancy,
      sizeSqFt: r.sizeSqFt,
      description: r.description,
      amenities: JSON.parse(r.amenities || '[]'),
      pricePerNight: r.pricePerNight,
      originalPrice: r.originalPrice,
      availableCount: r.availableCount,
      images: JSON.parse(r.images || '[]'),
      breakfastIncluded: r.breakfastIncluded,
      freeCancellation: r.freeCancellation,
    })),
  };

  return <HotelDetailClient hotel={formattedHotel} />;
}
