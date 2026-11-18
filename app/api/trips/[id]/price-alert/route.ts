import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { z } from 'zod';

const PriceAlertSchema = z.object({
  productType: z.enum(['FLIGHT', 'HOTEL']),
  searchCriteria: z.record(z.any()),
  targetPriceBDT: z.number().int().positive(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();
    const body = await req.json();
    const parseResult = PriceAlertSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json({ success: false, error: 'Invalid price alert criteria' }, { status: 400 });
    }

    const { productType, searchCriteria, targetPriceBDT, email, phone } = parseResult.data;
    const alertEmail = email || session?.user?.email || null;
    const alertPhone = phone || session?.user?.phone || null;

    if (!alertEmail && !alertPhone) {
      return NextResponse.json(
        { success: false, error: 'Please provide an email or phone number to receive alerts.' },
        { status: 400 }
      );
    }

    const alert = await prisma.priceAlertLink.create({
      data: {
        tripId: id,
        productType,
        searchCriteriaJson: JSON.stringify(searchCriteria),
        targetPriceBDT,
        userEmail: alertEmail,
        userPhone: alertPhone,
        active: true,
      },
    });

    return NextResponse.json({
      success: true,
      alertId: alert.id,
      message: `Price alert set for ৳${targetPriceBDT.toLocaleString()} BDT. We'll notify you as soon as fares drop!`,
    });
  } catch (err: any) {
    console.error('[API: /api/trips/[id]/price-alert] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to create price alert' }, { status: 500 });
  }
}
