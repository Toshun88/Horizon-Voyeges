import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashToken, constantTimeCompare } from '@/lib/crypto';
import { getServerConfig } from '@/lib/serverConfig';
import { BOOKING_INTENT_COOKIE_NAME, resumeBookingIntent } from '@/lib/booking/bookingIntent';
import { validateSafeRedirect } from '@/lib/auth/validators';
import { logSecurityEvent } from '@/lib/auth/audit';

export const SESSION_COOKIE_NAME = 'hv_session';
export const EDGE_BADGE_COOKIE_NAME = 'hv_role_sig';

const DEFAULT_SESSION_DAYS = 7;
const REMEMBER_ME_DAYS = 30;
const ADMIN_STAFF_HOURS = 12;

export function parseUserAgent(ua: string | null | undefined): {
  deviceName: string;
  browser: string;
  os: string;
} {
  if (!ua) {
    return { deviceName: 'Web Client', browser: 'Browser', os: 'Unknown OS' };
  }
  const browser = ua.includes('Edg/')
    ? 'Edge'
    : ua.includes('Chrome/')
    ? 'Chrome'
    : ua.includes('Firefox/')
    ? 'Firefox'
    : ua.includes('Safari/')
    ? 'Safari'
    : 'Browser';

  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Android')
    ? 'Android'
    : ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : ua.includes('Mac OS')
    ? 'macOS'
    : ua.includes('Linux')
    ? 'Linux'
    : 'OS';

  return {
    deviceName: `${browser} on ${os}`,
    browser,
    os,
  };
}

export interface EdgeBadgePayload {
  uid: string;
  role: string;
  name?: string;
  email?: string | null;
  phone?: string | null;
  tfa: boolean;
  exp: number;
}

/**
 * Creates a compact HMAC-signed edge badge payload so Next.js middleware
 * and serverless functions can verify role & identity without cross-container DB failure
 */
export function signEdgeBadge(payload: EdgeBadgePayload): string {
  const config = getServerConfig();
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', config.AUTH_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifyEdgeBadge(token: string | undefined): EdgeBadgePayload | null {
  if (!token || !token.includes('.')) return null;
  try {
    const [data, sig] = token.split('.');
    const config = getServerConfig();
    const expectedSig = crypto
      .createHmac('sha256', config.AUTH_SECRET)
      .update(data)
      .digest('base64url');

    if (!constantTimeCompare(sig, expectedSig)) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface CreateSessionInput {
  userId: string;
  role: string;
  rememberMe?: boolean;
  twoFactorVerified?: boolean;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAuthSession(input: CreateSessionInput): Promise<{
  rawSessionToken: string;
  edgeBadgeToken: string;
  session: any;
  expiresAt: Date;
}> {
  const {
    userId,
    role,
    rememberMe = false,
    twoFactorVerified = false,
    ipAddress,
    userAgent,
  } = input;

  const rawSessionToken = crypto.randomBytes(32).toString('hex');
  const sessionTokenHash = hashToken(`SESSION:${rawSessionToken}`);
  const { deviceName, browser, os } = parseUserAgent(userAgent);

  const isPrivileged = role === 'ADMIN' || role === 'STAFF';
  const durationMs = isPrivileged
    ? ADMIN_STAFF_HOURS * 60 * 60 * 1000
    : (rememberMe ? REMEMBER_ME_DAYS : DEFAULT_SESSION_DAYS) * 24 * 60 * 60 * 1000;

  const expiresAt = new Date(Date.now() + durationMs);

  const session = await prisma.authSession.create({
    data: {
      sessionTokenHash,
      userId,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
      deviceName,
      browser,
      os,
      approxLocation: 'Dhaka, Bangladesh',
      rememberMe,
      twoFactorVerified,
      reauthenticatedAt: new Date(),
      lastActiveAt: new Date(),
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: {
      lastLoginAt: new Date(),
      failedLoginCount: 0,
      lockedUntil: null,
    },
  });

  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, phone: true },
  });

  const edgeBadgeToken = signEdgeBadge({
    uid: userId,
    role,
    name: userRecord?.name,
    email: userRecord?.email,
    phone: userRecord?.phone,
    tfa: twoFactorVerified,
    exp: expiresAt.getTime(),
  });

  return {
    rawSessionToken,
    edgeBadgeToken,
    session,
    expiresAt,
  };
}

export function attachSessionCookies(
  res: NextResponse,
  rawSessionToken: string,
  edgeBadgeToken: string,
  expiresAt: Date
): void {
  const isProd = process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';

  res.cookies.set(SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  res.cookies.set(EDGE_BADGE_COOKIE_NAME, edgeBadgeToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookies(res: NextResponse): void {
  const isProd = process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });
  res.cookies.set(EDGE_BADGE_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });
}

export interface CreateSessionResponseOptions {
  user: any;
  req: NextRequest | Request;
  rememberMe?: boolean;
  twoFactorVerified?: boolean;
  redirectTo?: string | null;
  loginMethod?: string;
  unlinkedGuestBookingsCount?: number;
  customData?: Record<string, any>;
}

export async function createSessionResponse(options: CreateSessionResponseOptions): Promise<NextResponse> {
  const {
    user,
    req,
    rememberMe = true,
    twoFactorVerified = true,
    redirectTo: rawRedirect,
    loginMethod = 'SESSION_CREATED',
    unlinkedGuestBookingsCount,
    customData = {},
  } = options;

  let ip = '127.0.0.1';
  let userAgent = '';
  let intentCookie: string | undefined;

  if ('headers' in req) {
    ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    userAgent = req.headers.get('user-agent') || '';
  }
  if ('cookies' in req && typeof (req as any).cookies?.get === 'function') {
    intentCookie = (req as any).cookies.get(BOOKING_INTENT_COOKIE_NAME)?.value;
  }

  const { rawSessionToken, edgeBadgeToken, expiresAt } = await createAuthSession({
    userId: user.id,
    role: user.role,
    rememberMe,
    twoFactorVerified,
    ipAddress: ip,
    userAgent,
  });

  await logSecurityEvent({
    userId: user.id,
    action: 'LOGIN',
    details: { method: loginMethod },
    ipAddress: ip,
    userAgent,
  });

  // Resume booking intent if any
  let resumedIntent = null;
  if (intentCookie) {
    try {
      resumedIntent = await resumeBookingIntent(intentCookie, user.id);
    } catch {
      resumedIntent = null;
    }
  }

  const defaultDest = resumedIntent?.returnUrl || '/account';
  const redirectTo = validateSafeRedirect(rawRedirect, defaultDest);

  const res = NextResponse.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      gender: user.gender || null,
      dateOfBirth: user.dateOfBirth || null,
      nationality: user.nationality || 'Bangladeshi',
      address: user.address || null,
      emailVerified: !!user.emailVerifiedAt,
      phoneVerified: !!user.phoneVerifiedAt,
      totpEnabled: !!user.totpEnabled,
      preferredLanguage: user.preferredLanguage,
      preferredCurrency: user.preferredCurrency,
      loyaltyPoints: user.loyaltyPoints ?? 100,
      referralCode: user.referralCode,
    },
    redirectTo,
    bookingIntent: resumedIntent,
    unlinkedGuestBookingsCount: unlinkedGuestBookingsCount ?? 0,
    ...customData,
  });

  attachSessionCookies(res, rawSessionToken, edgeBadgeToken, expiresAt);
  return res;
}

export async function getSessionFromToken(rawToken: string | undefined | null) {
  if (!rawToken) return null;
  const sessionTokenHash = hashToken(`SESSION:${rawToken}`);

  const session = await prisma.authSession.findUnique({
    where: { sessionTokenHash },
    include: { user: true },
  });

  if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
    return null;
  }

  if (session.user.status !== 'ACTIVE') {
    return null;
  }

  // Sliding expiration update if lastActiveAt > 5 minutes ago
  if (Date.now() - session.lastActiveAt.getTime() > 5 * 60 * 1000) {
    const extensionMs = session.rememberMe
      ? REMEMBER_ME_DAYS * 24 * 60 * 60 * 1000
      : DEFAULT_SESSION_DAYS * 24 * 60 * 60 * 1000;

    await prisma.authSession
      .update({
        where: { id: session.id },
        data: {
          lastActiveAt: new Date(),
          expiresAt: new Date(Date.now() + extensionMs),
        },
      })
      .catch(() => {});
  }

  return session;
}

export async function getCurrentSession(req?: NextRequest | Request) {
  try {
    let rawToken: string | undefined;
    let edgeToken: string | undefined;

    if (req && 'cookies' in req && typeof (req as NextRequest).cookies?.get === 'function') {
      rawToken = (req as NextRequest).cookies.get(SESSION_COOKIE_NAME)?.value;
      edgeToken = (req as NextRequest).cookies.get(EDGE_BADGE_COOKIE_NAME)?.value;
    }

    if (!rawToken || !edgeToken) {
      if (req && 'headers' in req) {
        const cookieHeader = req.headers.get('cookie') || '';
        const rawMatch = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
        if (rawMatch) rawToken = decodeURIComponent(rawMatch[1]);
        const edgeMatch = cookieHeader.match(new RegExp(`(?:^|;\\s*)${EDGE_BADGE_COOKIE_NAME}=([^;]+)`));
        if (edgeMatch) edgeToken = decodeURIComponent(edgeMatch[1]);
      }
    }

    if (!rawToken || !edgeToken) {
      try {
        const cookieStore = await cookies();
        if (!rawToken) rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
        if (!edgeToken) edgeToken = cookieStore.get(EDGE_BADGE_COOKIE_NAME)?.value;
      } catch {}
    }

    // 1. Try DB session lookup from rawToken
    let session = await getSessionFromToken(rawToken);
    if (session) return session;

    // 2. Serverless fallback: verify cryptographic edge badge
    if (edgeToken) {
      const badge = verifyEdgeBadge(edgeToken);
      if (badge && badge.exp > Date.now()) {
        let user = await prisma.user.findUnique({
          where: { id: badge.uid },
        });

        if (!user && badge.email) {
          user = await prisma.user.findUnique({
            where: { email: badge.email },
          });
        }
        if (!user && badge.phone) {
          user = await prisma.user.findUnique({
            where: { phone: badge.phone },
          });
        }

        // If newly created on another serverless container, restore user locally in this container's SQLite
        if (!user && (badge.email || badge.phone)) {
          user = await prisma.user.upsert({
            where: badge.email ? { email: badge.email } : { phone: badge.phone! },
            update: {},
            create: {
              id: badge.uid,
              name: badge.name || 'Verified Traveler',
              email: badge.email || null,
              phone: badge.phone || null,
              role: (badge.role as any) || 'CUSTOMER',
              status: 'ACTIVE',
              termsAcceptedAt: new Date(),
              emailVerifiedAt: badge.email ? new Date() : null,
              phoneVerifiedAt: badge.phone ? new Date() : null,
            },
          });
        }

        if (user && user.status === 'ACTIVE') {
          return {
            id: `serverless-${badge.uid}`,
            sessionTokenHash: rawToken ? hashToken(`SESSION:${rawToken}`) : 'serverless',
            userId: user.id,
            user,
            role: user.role,
            rememberMe: true,
            twoFactorVerified: badge.tfa,
            deviceName: 'Web Client',
            browser: 'Browser',
            os: 'Web',
            approxLocation: 'Dhaka, Bangladesh',
            lastActiveAt: new Date(),
            expiresAt: new Date(badge.exp),
            reauthenticatedAt: new Date(),
            revokedAt: null,
          };
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function revokeSessionById(sessionId: string, userId: string): Promise<boolean> {
  const updated = await prisma.authSession.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return updated.count > 0;
}

export async function revokeAllUserSessions(userId: string, exceptSessionId?: string): Promise<number> {
  const updated = await prisma.authSession.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  });
  return updated.count;
}
