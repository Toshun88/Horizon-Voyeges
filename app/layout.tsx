import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import ClientLayout from '@/components/layout/ClientLayout';
import Analytics from '@/components/analytics/Analytics';
import { APP_CONFIG } from '@/lib/constants';
import { getCurrentSession } from '@/lib/auth/session';
import prisma from '@/lib/prisma';

// Self-hosted local fonts — eliminates external fonts.gstatic.com requests & Turbopack dev fetch timeouts
const inter = localFont({
  src: './fonts/inter-latin-var.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
  preload: true,
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Arial', 'sans-serif'],
});

const hindSiliguri = localFont({
  src: [
    { path: './fonts/hind-siliguri-400-bengali.woff2', weight: '400', style: 'normal' },
    { path: './fonts/hind-siliguri-600-bengali.woff2', weight: '600', style: 'normal' },
    { path: './fonts/hind-siliguri-700-bengali.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-hind-siliguri',
  display: 'swap',
  preload: false,
  fallback: ['var(--font-inter)', 'Noto Sans Bengali', 'sans-serif'],
});

export const viewport: Viewport = {
  themeColor: '#0B2545',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Horizon Voyages | Flights, Hotels, Holidays, Visa & Bus Booking in Bangladesh',
  description:
    'Leading Online Travel Agency (OTA) in Bangladesh. Book cheap flights, Cox\'s Bazar hotels, Sylhet eco-resorts, Umrah packages, and visa services with bKash, Nagad & cards.',
  keywords: [
    'cheap flight tickets Bangladesh',
    'hotel booking Cox\'s Bazar',
    'tour packages Bangladesh',
    'Dhaka to Dubai flight',
    'visa assistance Dhaka',
    'Umrah packages Bangladesh',
    'GoZayaan alternative',
    'bKash flight booking',
  ],
  authors: [{ name: 'Horizon Voyages' }],
  metadataBase: new URL(process.env.APP_BASE_URL || 'https://horizon-voyages-4ir8.netlify.app'),
  openGraph: {
    title: 'Horizon Voyages - Your Gateway to Seamless Journeys',
    description:
      'Search and book domestic flights, luxury resorts, holidays and visa services in Bangladesh with bKash, Nagad and credit cards.',
    url: 'https://horizonvoyages.com',
    siteName: 'Horizon Voyages',
    locale: 'en_BD',
    type: 'website',
  },
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Horizon Voyages',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Horizon Voyages Bangladesh',
    description: 'Premier online travel agency for flight, hotel, and holiday bookings in Bangladesh.',
  },
};

const travelAgencyJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'TravelAgency',
  name: APP_CONFIG.brandName,
  alternateName: APP_CONFIG.brandNameBn,
  url: 'https://horizonvoyages.com',
  logo: 'https://horizonvoyages.com/logo.png',
  telephone: APP_CONFIG.hotline,
  email: APP_CONFIG.supportEmail,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Level 9, Crystal Palace, SE(D) 22 Road 140, Gulshan South Avenue',
    addressLocality: 'Dhaka',
    postalCode: '1212',
    addressCountry: 'BD',
  },
  priceRange: '৳৳',
  currenciesAccepted: 'BDT, USD',
  paymentAccepted: 'bKash, Nagad, Rocket, Credit Card, Cash',
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '00:00',
      closes: '23:59',
    },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let initialUser: any = null;
  let initialUnlinkedCount = 0;

  try {
    const session = await getCurrentSession();
    if (session && session.user) {
      initialUser = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        phone: session.user.phone,
        role: session.user.role,
        emailVerified: !!session.user.emailVerifiedAt,
        phoneVerified: !!session.user.phoneVerifiedAt,
        totpEnabled: !!session.user.totpEnabled,
        preferredLanguage: session.user.preferredLanguage,
        preferredCurrency: session.user.preferredCurrency,
        loyaltyPoints: session.user.loyaltyPoints,
        referralCode: session.user.referralCode,
      };

      initialUnlinkedCount = await prisma.booking.count({
        where: {
          userId: null,
          OR: [
            ...(session.user.email ? [{ guestEmail: session.user.email }] : []),
            ...(session.user.phone ? [{ guestPhone: session.user.phone }] : []),
          ],
        },
      }).catch(() => 0);
    }
  } catch {
    initialUser = null;
  }

  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${hindSiliguri.variable} overflow-x-hidden max-w-full`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className="font-sans antialiased bg-brand-bg text-brand-navy overflow-x-hidden max-w-full min-h-screen" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(travelAgencyJsonLd) }}
        />
        <Analytics />
        <ClientLayout initialUser={initialUser} initialUnlinkedCount={initialUnlinkedCount}>
          {children}
        </ClientLayout>
      </body>
    </html>
  );
}
