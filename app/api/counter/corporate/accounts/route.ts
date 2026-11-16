import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    const accounts = await prisma.corporateAccount.findMany({
      orderBy: { companyName: 'asc' },
    });

    return NextResponse.json({
      success: true,
      accounts: accounts.map((c) => ({
        id: c.id,
        accountCode: c.accountCode,
        companyName: c.companyName,
        contactPerson: c.contactPerson,
        contactPhone: c.contactPhone,
        contactEmail: c.contactEmail,
        creditLimitBDT: Number(c.creditLimitPaisa) / 100,
        usedCreditBDT: Number(c.usedCreditPaisa) / 100,
        availableCreditBDT: Number(c.creditLimitPaisa - c.usedCreditPaisa) / 100,
        status: c.status,
        paymentTermsDays: c.paymentTermsDays,
      })),
    });
  } catch (error: any) {
    console.error('Error fetching corporate accounts:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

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
    const { accountId, amountBDT, paymentMethod = 'BANK_TRANSFER', referenceNumber, notes } = body;

    if (!accountId || !amountBDT || amountBDT <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid corporate account and payment amount are required' },
        { status: 400 }
      );
    }

    const account = await prisma.corporateAccount.findUnique({
      where: { id: accountId },
    });

    if (!account) {
      return NextResponse.json({ success: false, error: 'Corporate account not found' }, { status: 404 });
    }

    const paymentPaisa = BigInt(Math.round(amountBDT * 100));
    const newUsedCredit = account.usedCreditPaisa > paymentPaisa ? account.usedCreditPaisa - paymentPaisa : BigInt(0);

    const updated = await prisma.corporateAccount.update({
      where: { id: account.id },
      data: {
        usedCreditPaisa: newUsedCredit,
      },
    });

    // Record audit log
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        actor: session.user.role,
        action: 'CORPORATE_PAYMENT_COLLECTED',
        entityType: 'CORPORATE_ACCOUNT',
        entityId: account.id,
        detailsJson: JSON.stringify({
          accountCode: account.accountCode,
          companyName: account.companyName,
          amountBDT,
          paymentMethod,
          referenceNumber,
          notes,
          collector: session.user.name,
        }),
        severity: 'INFO',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Payment of ৳${amountBDT.toLocaleString()} received for ${account.companyName}`,
      data: {
        accountCode: updated.accountCode,
        companyName: updated.companyName,
        usedCreditBDT: Number(updated.usedCreditPaisa) / 100,
        availableCreditBDT: Number(updated.creditLimitPaisa - updated.usedCreditPaisa) / 100,
      },
    });
  } catch (error: any) {
    console.error('Error recording corporate payment:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
