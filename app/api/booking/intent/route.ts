import { NextRequest, NextResponse } from 'next/server';
import {
  createBookingIntent,
  getActiveBookingIntent,
  getBookingIntentByToken,
  attachIntentCookie,
  clearIntentCookie,
} from '@/lib/booking/bookingIntent';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    const body = await req.json();
    const {
      productType,
      productTitle,
      itemId,
      itemPayload,
      searchParams,
      passengersCount = 1,
      priceShownBDT,
      currency = 'BDT',
      returnUrl = '/booking',
    } = body;

    if (!productType || !productTitle || priceShownBDT === undefined) {
      return NextResponse.json(
        { success: false, error: 'Missing required intent fields: productType, productTitle, priceShownBDT' },
        { status: 400 }
      );
    }

    const { intentToken, intent } = await createBookingIntent(
      {
        productType,
        productTitle,
        itemId,
        itemPayload,
        searchParams,
        passengersCount,
        priceShownBDT,
        currency,
        returnUrl,
      },
      session?.userId || null
    );

    const res = NextResponse.json({
      success: true,
      intentToken,
      intent: {
        id: intent.id,
        productType: intent.productType,
        productTitle: intent.productTitle,
        priceShownBDT: intent.priceShownBDT,
        passengersCount: intent.passengersCount,
        returnUrl: intent.returnUrl,
      },
    });

    attachIntentCookie(res, intentToken);
    return res;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl?.searchParams?.get('token');
    const intent = token
      ? await getBookingIntentByToken(token)
      : await getActiveBookingIntent();

    if (!intent) {
      return NextResponse.json({ success: false, intent: null });
    }

    return NextResponse.json({
      success: true,
      intent,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const res = NextResponse.json({ success: true, message: 'Intent cleared' });
    clearIntentCookie(res);
    return res;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Failed to clear intent' }, { status: 500 });
  }
}
