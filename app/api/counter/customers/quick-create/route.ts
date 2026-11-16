import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { normalizePhone } from '@/lib/auth/validators';
import { maskIdNumber, encryptData } from '@/lib/crypto';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { name, phone, email, nidNumber, gender = 'MALE', marketingConsent = false } = body;

    if (!name || name.trim().length < 2) {
      return NextResponse.json({ success: false, error: 'Full name is required' }, { status: 400 });
    }

    const phoneNorm = normalizePhone(phone);
    if (!phoneNorm.valid) {
      return NextResponse.json(
        { success: false, error: phoneNorm.error || 'Valid phone number is required' },
        { status: 400 }
      );
    }

    let nidEncrypted: string | null = null;
    let nidMasked: string | null = null;
    if (nidNumber && nidNumber.trim().length >= 5) {
      nidEncrypted = encryptData(nidNumber.trim());
      nidMasked = maskIdNumber(nidNumber.trim());
    }

    const customer = await prisma.walkInCustomer.upsert({
      where: { phone: phoneNorm.e164 },
      update: {
        name: name.trim(),
        email: email ? email.trim().toLowerCase() : undefined,
        gender,
        marketingConsent: Boolean(marketingConsent),
        nidNumberEncrypted: nidEncrypted || undefined,
        nidNumberMasked: nidMasked || undefined,
      },
      create: {
        phone: phoneNorm.e164,
        name: name.trim(),
        email: email ? email.trim().toLowerCase() : null,
        gender,
        marketingConsent: Boolean(marketingConsent),
        nidNumberEncrypted: nidEncrypted,
        nidNumberMasked: nidMasked,
      },
    });

    return NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        gender: customer.gender,
        loyaltyPoints: customer.loyaltyPoints,
        marketingConsent: customer.marketingConsent,
        nidNumberMasked: customer.nidNumberMasked,
      },
    });
  } catch (error: any) {
    console.error('Error creating walk-in customer:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
