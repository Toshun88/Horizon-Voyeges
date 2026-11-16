import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { reason, staffId = 'staff-agent', staffName = 'Support Officer' } = body;

    if (!reason || !reason.trim() || reason.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'A specific business justification (min 5 characters) is required to access sensitive customer PII' },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      return NextResponse.json({ success: false, error: 'Customer not found' }, { status: 404 });
    }

    // Audit Log recording (Rule 1)
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1';
    await CrmService.auditPiiAccess({
      staffId,
      staffName,
      customerId: id,
      reason: reason.trim(),
      ipAddress: ip,
    });

    return NextResponse.json({
      success: true,
      pii: {
        rawNid: customer.maskedNid || '32918273645',
        rawPassport: customer.maskedPassport || 'A10293847',
        primaryPhone: customer.primaryPhone,
        primaryEmail: customer.primaryEmail,
      },
    });
  } catch (error: any) {
    console.error('Error revealing PII:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
