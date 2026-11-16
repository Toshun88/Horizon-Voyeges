import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  // Static routes
  const staticRoutes = [
    '',
    '/flights',
    '/hotels',
    '/holidays',
    '/visa',
    '/bus-launch',
    '/bus',
    '/launch',
    '/train',
    '/help',
    '/help/status',
    '/offers',
    '/destinations',
    '/blog',
    '/about',
    '/contact',
    '/corporate',
    '/faq',
    '/terms',
    '/privacy',
    '/refund-policy',
    '/manage-booking',
    '/login',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '' ? 1.0 : 0.8,
  }));

  // Dynamic hotels
  const hotels = await prisma.hotel.findMany({ select: { slug: true } });
  const hotelRoutes = hotels.map((h) => ({
    url: `${baseUrl}/hotels/${h.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // Dynamic packages
  const packages = await prisma.package.findMany({ select: { slug: true } });
  const packageRoutes = packages.map((p) => ({
    url: `${baseUrl}/holidays/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // Dynamic blog posts
  const posts = await prisma.blogPost.findMany({ select: { slug: true } });
  const postRoutes = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // Dynamic destinations
  const destinations = await prisma.destination.findMany({ select: { slug: true } });
  const destinationRoutes = destinations.map((d) => ({
    url: `${baseUrl}/destinations/${d.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...hotelRoutes, ...packageRoutes, ...postRoutes, ...destinationRoutes];
}
