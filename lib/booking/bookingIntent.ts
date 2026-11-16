import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export const BOOKING_INTENT_COOKIE_NAME = 'hv_booking_intent';
const INTENT_TTL_MINUTES = 60;

export interface BookingIntentPayload {
  productType: 'FLIGHT' | 'HOTEL' | 'BUS' | 'LAUNCH' | 'TRAIN' | 'PACKAGE' | 'VISA' | 'OTHER';
  productTitle: string;
  itemId?: string;
  itemPayload: any;
  searchParams?: any;
  passengersCount?: number;
  priceShownBDT: number;
  currency?: string;
  returnUrl?: string;
}

/**
 * Creates a server-side BookingIntent persisted in DB with a signed cookie token
 */
export async function createBookingIntent(payload: BookingIntentPayload, userId?: string | null) {
  const intentToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + INTENT_TTL_MINUTES * 60 * 1000);
  const priceShownPaisa = Math.round(payload.priceShownBDT * 100);

  const intent = await prisma.bookingIntent.create({
    data: {
      intentToken,
      userId: userId || null,
      productType: payload.productType,
      productTitle: payload.productTitle,
      itemId: payload.itemId || null,
      itemPayloadJson: JSON.stringify(payload.itemPayload),
      searchParamsJson: payload.searchParams ? JSON.stringify(payload.searchParams) : null,
      passengersCount: payload.passengersCount || 1,
      priceShownBDT: payload.priceShownBDT,
      priceShownPaisa,
      currency: payload.currency || 'BDT',
      returnUrl: payload.returnUrl || '/booking',
      expiresAt,
    },
  });

  return { intentToken, intent };
}

/**
 * Retrieves an active BookingIntent from DB
 */
export async function getBookingIntentByToken(token: string | undefined | null) {
  if (!token) return null;

  const intent = await prisma.bookingIntent.findUnique({
    where: { intentToken: token },
  });

  if (!intent) return null;

  // Check TTL
  if (intent.expiresAt.getTime() < Date.now()) {
    return null;
  }

  return {
    ...intent,
    itemPayload: JSON.parse(intent.itemPayloadJson),
    searchParams: intent.searchParamsJson ? JSON.parse(intent.searchParamsJson) : null,
  };
}

/**
 * Gets the active BookingIntent from the request's cookies
 */
export async function getActiveBookingIntent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(BOOKING_INTENT_COOKIE_NAME)?.value;
  return getBookingIntentByToken(token);
}

/**
 * Associates an intent with the newly logged-in user and marks resumed
 */
export async function resumeBookingIntent(token: string, userId: string) {
  const intent = await getBookingIntentByToken(token);
  if (!intent) return null;

  const updated = await prisma.bookingIntent.update({
    where: { id: intent.id },
    data: {
      userId,
      resumedAt: new Date(),
    },
  });

  return {
    ...updated,
    itemPayload: JSON.parse(updated.itemPayloadJson),
    searchParams: updated.searchParamsJson ? JSON.parse(updated.searchParamsJson) : null,
  };
}

/**
 * Attaches the BookingIntent cookie to an HTTP response
 */
export function attachIntentCookie(res: NextResponse, token: string): void {
  const isProd = process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';
  res.cookies.set(BOOKING_INTENT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: INTENT_TTL_MINUTES * 60,
  });
}

/**
 * Clears the BookingIntent cookie after successful conversion
 */
export function clearIntentCookie(res: NextResponse): void {
  res.cookies.set(BOOKING_INTENT_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
}

/**
 * Marks an intent as converted to a confirmed booking
 */
export async function markIntentConverted(token: string) {
  try {
    await prisma.bookingIntent.update({
      where: { intentToken: token },
      data: { convertedAt: new Date() },
    });
  } catch {
    // Non-blocking
  }
}
