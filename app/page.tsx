import React from 'react';
import dynamic from 'next/dynamic';
import prisma from '@/lib/prisma';
import HeroSection from '@/components/home/HeroSection';
import OffersCarousel from '@/components/home/OffersCarousel';
import PopularFlights from '@/components/home/PopularFlights';
import TopHotels from '@/components/home/TopHotels';
import HolidayPackages from '@/components/home/HolidayPackages';
import HajjUmrahBanner from '@/components/home/HajjUmrahBanner';
import VisaAssistanceSection from '@/components/home/VisaAssistanceSection';
import WhyBookWithUs from '@/components/home/WhyBookWithUs';
import PartnersMarquee from '@/components/home/PartnersMarquee';
import BlogPreview from '@/components/home/BlogPreview';

// Dynamically import far-below-the-fold non-critical components without adding excessive Suspense boundaries
const ReviewsSlider = dynamic(() => import('@/components/home/ReviewsSlider'), {
  loading: () => <div className="py-14 bg-white h-72 animate-pulse" />,
});
const AppDownloadSection = dynamic(() => import('@/components/home/AppDownloadSection'), {
  loading: () => <div className="py-14 bg-brand-navy h-64 animate-pulse" />,
});

export const revalidate = 120; // 2 minutes ISR cache

export default async function HomePage() {
  // Parallel fetch with strict column projection (select) to minimize payload size and TTFB
  const [offers, hotels, packages, reviews, blogPosts] = await Promise.all([
    prisma.offer.findMany({
      select: {
        id: true,
        code: true,
        title: true,
        titleBn: true,
        subtitle: true,
        description: true,
        badge: true,
        partnerName: true,
        validUntil: true,
        category: true,
      },
      take: 6,
    }),
    prisma.hotel.findMany({
      where: { featured: true },
      select: {
        id: true,
        name: true,
        slug: true,
        starRating: true,
        guestRating: true,
        reviewCount: true,
        location: true,
        city: true,
        mainImage: true,
        startingPrice: true,
        amenities: true,
      },
      take: 4,
    }),
    prisma.package.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        destination: true,
        country: true,
        durationDays: true,
        durationNights: true,
        pricePerPerson: true,
        originalPrice: true,
        mainImage: true,
        isHajjUmrah: true,
        featured: true,
        rating: true,
      },
      take: 6,
    }),
    prisma.review.findMany({
      select: {
        id: true,
        authorName: true,
        authorLocation: true,
        rating: true,
        comment: true,
        bookingType: true,
        date: true,
        verified: true,
      },
      take: 6,
    }),
    prisma.blogPost.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        titleBn: true,
        excerpt: true,
        excerptBn: true,
        author: true,
        coverImage: true,
        category: true,
        publishedAt: true,
        readTime: true,
      },
      take: 3,
    }),
  ]);

  const formattedHotels = hotels.map((h) => ({
    id: h.id,
    name: h.name,
    slug: h.slug,
    starRating: h.starRating,
    guestRating: h.guestRating,
    reviewCount: h.reviewCount,
    location: h.location,
    city: h.city,
    mainImage: h.mainImage,
    startingPrice: h.startingPrice,
    originalPrice: Math.round(h.startingPrice * 1.25),
    amenities: JSON.parse(h.amenities || '[]'),
  }));

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. Hero with Tabbed Search (LCP priority) */}
      <HeroSection />

      {/* 2. Offers Carousel */}
      <OffersCarousel offers={offers} />

      {/* 3. Popular Domestic & International Flights */}
      <PopularFlights />

      {/* 4. Top Hotels & Eco-Resorts */}
      <div className="contain-section">
        <TopHotels hotels={formattedHotels} />
      </div>

      {/* 5. Holiday Packages */}
      <div className="contain-section">
        <HolidayPackages packages={packages} />
      </div>

      {/* 6. Hajj & Umrah Pilgrimage Banner */}
      <div className="contain-section">
        <HajjUmrahBanner />
      </div>

      {/* 7. Visa Assistance Section */}
      <div className="contain-section">
        <VisaAssistanceSection />
      </div>

      {/* 8. Why Book With Us */}
      <div className="contain-section">
        <WhyBookWithUs />
      </div>

      {/* 9. Payment & Airline Partners Marquee */}
      <div className="contain-section">
        <PartnersMarquee />
      </div>

      {/* 10. Verified Reviews Slider (Deferred below fold) */}
      <div className="contain-section">
        <ReviewsSlider reviews={reviews} />
      </div>

      {/* 11. Mobile App Download Section (Deferred below fold) */}
      <div className="contain-section">
        <AppDownloadSection />
      </div>

      {/* 12. Blog Preview */}
      <div className="contain-section">
        <BlogPreview posts={blogPosts} />
      </div>
    </div>
  );
}
