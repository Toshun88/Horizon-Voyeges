/**
 * Horizon Voyages - Central Route Access & Permission Classification
 * Defines Public, Auth-Required, and Role-Required routes across the application.
 */

export const ROUTE_CLASSES = {
  PUBLIC_PAGES: [
    '/',
    '/flights',
    '/hotels',
    '/holidays',
    '/visa',
    '/bus-launch',
    '/bus',
    '/launch',
    '/train',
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
    '/help',
    '/help/status',
    '/login',
    '/signup',
    '/register',
    '/forgot-password',
    '/planner',
    '/offline',
  ],

  PUBLIC_API_PREFIXES: [
    '/api/airports/search',
    '/api/flights/search',
    '/api/hotels/search',
    '/api/transport/search',
    '/api/train/search',
    '/api/train/stations',
    '/api/train/runs',
    '/api/currency/rates',
    '/api/promo/validate',
    '/api/health',
    '/api/help/',
    '/api/webhooks/',
    '/api/auth/',
    '/api/crm/unsubscribe',
    '/api/crm/inbox/webhook/',
    '/api/planner/',
    '/api/trips/share/',
    '/api/trips/preview/export',
  ],

  // Stateful booking, holding, paying, and account actions that strictly require an active authenticated user
  AUTH_REQUIRED_PAGES: [
    '/booking',
    '/account',
    '/account/bookings',
    '/manage-booking',
  ],

  AUTH_REQUIRED_API_PREFIXES: [
    '/api/account/',
    '/api/bookings',
    '/api/booking/',
    '/api/payments/initiate',
    '/api/payments/sslcommerz/init',
    '/api/bus/lock',
    '/api/bus/book',
    '/api/launch/lock',
    '/api/launch/book',
    '/api/train/hold',
    '/api/train/auto-allocate',
    '/api/train/confirm-booking',
    '/api/train/assisted-request',
    '/api/trips',
  ],

  ROLE_REQUIRED_PREFIXES: {
    ADMIN: ['/admin', '/api/admin/'],
    STAFF_COUNTER: ['/counter', '/api/counter/'],
    AGENT: ['/agent', '/api/agent/'],
    SUPPORT_CRM: ['/admin/support', '/admin/crm', '/api/crm/'],
  },
};

/**
 * Checks if a pathname matches public browsing routes
 */
export function isPublicPath(pathname: string): boolean {
  // Allow dynamic public routes: /hotels/*, /holidays/*, /destinations/*, /blog/*, /train/*, /verify/*
  if (
    pathname.startsWith('/hotels/') ||
    pathname.startsWith('/holidays/') ||
    pathname.startsWith('/destinations/') ||
    pathname.startsWith('/blog/') ||
    pathname.startsWith('/train/') ||
    pathname.startsWith('/verify/') ||
    pathname.startsWith('/trips/share/')
  ) {
    return true;
  }

  // Exact public page match
  if (ROUTE_CLASSES.PUBLIC_PAGES.includes(pathname)) {
    return true;
  }

  // Public APIs
  for (const prefix of ROUTE_CLASSES.PUBLIC_API_PREFIXES) {
    if (pathname.startsWith(prefix)) return true;
  }

  return false;
}

/**
 * Checks if a pathname strictly requires a logged-in user
 */
export function isAuthRequiredPath(pathname: string): boolean {
  // Exclude intent creation, verified legacy guest lookup/cancellation, public shared trips, and stateless preview PDF export
  if (
    pathname === '/api/booking/intent' ||
    pathname === '/api/bookings/lookup' ||
    pathname === '/api/bookings/cancel' ||
    pathname === '/api/trips/preview/export' ||
    pathname.startsWith('/api/trips/share/')
  ) {
    return false;
  }

  for (const page of ROUTE_CLASSES.AUTH_REQUIRED_PAGES) {
    if (pathname === page || pathname.startsWith(`${page}/`)) return true;
  }

  for (const prefix of ROUTE_CLASSES.AUTH_REQUIRED_API_PREFIXES) {
    if (pathname.startsWith(prefix)) return true;
  }

  return false;
}

/**
 * Checks if a pathname requires specific staff/admin privileges
 */
export function isRoleRequiredPath(pathname: string): { required: boolean; role?: string } {
  if (pathname.startsWith('/counter') || pathname.startsWith('/api/counter/')) {
    return { required: true, role: 'STAFF' };
  }
  if (pathname.startsWith('/agent') || pathname.startsWith('/api/agent/')) {
    return { required: true, role: 'AGENT' };
  }
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin/')) {
    return { required: true, role: 'ADMIN' };
  }
  if (pathname.startsWith('/api/crm/') && !pathname.startsWith('/api/crm/unsubscribe') && !pathname.startsWith('/api/crm/inbox/webhook/')) {
    return { required: true, role: 'STAFF' };
  }
  return { required: false };
}
