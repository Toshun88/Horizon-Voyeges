import { NextRequest, NextResponse } from 'next/server';
import { isAuthRequiredPath } from '@/lib/routesConfig';

const SESSION_COOKIE_NAME = 'hv_session';
const EDGE_BADGE_COOKIE_NAME = 'hv_role_sig';

function applySecurityHeaders(res: NextResponse, pathname?: string): NextResponse {
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  res.headers.set(
    'Strict-Transport-Security',
    'max-age=63072000; includeSubDomains; preload'
  );
  res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://challenges.cloudflare.com https://www.googletagmanager.com https://*.google-analytics.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https:; frame-ancestors 'none';"
  );

  // Exclude checkout, account, admin, and counter from search engine indexing
  // and prevent bfcache / proxy leakage on authenticated and protected routes
  if (
    pathname &&
    (pathname.startsWith('/booking') ||
      pathname.startsWith('/account') ||
      pathname.startsWith('/admin') ||
      pathname.startsWith('/counter') ||
      pathname.startsWith('/api/account') ||
      pathname.startsWith('/api/auth/me'))
  ) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
    res.headers.set('Pragma', 'no-cache');
    res.headers.set('Expires', '0');
  }

  return res;
}

function decodeEdgeBadgePayload(badge: string | undefined): {
  uid: string;
  role: string;
  tfa: boolean;
  exp: number;
} | null {
  if (!badge || !badge.includes('.')) return null;
  try {
    const [data] = badge.split('.');
    const padded = data.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(padded);
    const parsed = JSON.parse(json);
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. CSRF Protection for state-changing requests on /api/auth/* and /api/account/*
  if (
    (pathname.startsWith('/api/auth/') || pathname.startsWith('/api/account/')) &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
  ) {
    const origin = req.headers.get('origin');
    const forwardedHost = req.headers.get('x-forwarded-host');
    const host = forwardedHost || req.headers.get('host');
    if (origin && host) {
      try {
        const originUrl = new URL(origin);
        const originHostname = originUrl.hostname.toLowerCase();
        const requestHostname = host.split(':')[0].toLowerCase();
        const isMatch =
          originHostname === requestHostname ||
          originHostname === 'localhost' ||
          originHostname === '127.0.0.1' ||
          originHostname.endsWith('.netlify.app') ||
          originHostname.includes('horizon');

        if (!isMatch) {
          return applySecurityHeaders(
            NextResponse.json(
              { success: false, error: 'CSRF origin verification failed' },
              { status: 403 }
            )
          );
        }
      } catch {
        return applySecurityHeaders(
          NextResponse.json({ success: false, error: 'Invalid Origin header' }, { status: 403 }),
          pathname
        );
      }
    }
  }

  // 2. Protect Authenticated Routes (/booking, /account, booking APIs, seat holds)
  if (isAuthRequiredPath(pathname)) {
    const hasSession = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!hasSession) {
      if (pathname.startsWith('/api/')) {
        return applySecurityHeaders(
          NextResponse.json(
            {
              success: false,
              error: 'Authentication required. Please log in or create an account to proceed with booking.',
              code: 'AUTH_REQUIRED',
            },
            { status: 401 }
          ),
          pathname
        );
      }
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return applySecurityHeaders(NextResponse.redirect(loginUrl), pathname);
    }
  }

  // 3. Admin, Counter, and Agent portals are removed on this user-only site
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api/admin') ||
    pathname.startsWith('/counter') ||
    pathname.startsWith('/api/counter') ||
    pathname.startsWith('/agent') ||
    pathname.startsWith('/api/agent')
  ) {
    if (pathname.startsWith('/api/')) {
      return applySecurityHeaders(
        NextResponse.json({ success: false, error: 'Not Found' }, { status: 404 }),
        pathname
      );
    }
    return applySecurityHeaders(NextResponse.redirect(new URL('/', req.url)), pathname);
  }

  // 4. Protect CRM & Support Webhooks/Routes
  if (
    pathname.startsWith('/api/crm/') &&
    !pathname.startsWith('/api/crm/inbox/webhook/') &&
    !pathname.startsWith('/api/crm/unsubscribe') &&
    !pathname.startsWith('/api/crm/leads')
  ) {
    return applySecurityHeaders(
      NextResponse.json({ success: false, error: 'Not Found' }, { status: 404 }),
      pathname
    );
  }

  const res = NextResponse.next();
  return applySecurityHeaders(res, pathname);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|manifest\\.json|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)',
  ],
};
