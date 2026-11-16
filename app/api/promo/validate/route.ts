import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { code, amount, category } = await request.json();

    if (!code) {
      return NextResponse.json({ valid: false, message: 'Enter a promo code' }, { status: 400 });
    }

    const offer = await prisma.offer.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!offer) {
      return NextResponse.json({ valid: false, message: 'Invalid or expired promo code' }, { status: 404 });
    }

    if (amount < offer.minSpend) {
      return NextResponse.json({
        valid: false,
        message: `Minimum spend of BDT ${offer.minSpend.toLocaleString()} required for this coupon.`,
      });
    }

    let discount = 0;
    if (offer.discountType === 'PERCENTAGE') {
      discount = Math.min(Math.round((amount * offer.discountValue) / 100), offer.maxDiscount);
    } else {
      discount = Math.min(offer.discountValue, amount);
    }

    return NextResponse.json({
      valid: true,
      code: offer.code,
      discount,
      message: `Coupon ${offer.code} applied! Saved BDT ${discount.toLocaleString()}`,
    });
  } catch (error: any) {
    return NextResponse.json({ valid: false, message: 'Failed to validate promo code' }, { status: 500 });
  }
}
