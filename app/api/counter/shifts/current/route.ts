import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { calculateShiftExpectedCash } from '@/lib/counter/counterService';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required' },
        { status: 401 }
      );
    }

    // Fetch staff profile with branch
    let staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: session.userId },
      include: { branch: true },
    });

    // If staffProfile does not exist yet (e.g. newly created staff or admin), create default
    if (!staffProfile) {
      const defaultBranch = await prisma.branch.findFirst({
        where: { code: 'BR-GULSHAN' },
      });
      staffProfile = await prisma.staffProfile.create({
        data: {
          userId: session.userId,
          employeeCode: `EMP-${session.userId.slice(0, 6).toUpperCase()}`,
          branchId: defaultBranch?.id || null,
          permissions: JSON.stringify(
            session.user.role === 'ADMIN'
              ? ['SELL', 'REFUND', 'VOID', 'DISCOUNT_APPROVE', 'SHIFT_APPROVE', 'ADMIN']
              : ['SELL', 'REFUND', 'REPRINT']
          ),
        },
        include: { branch: true },
      });
    }

    // Available counters in the branch
    const branchId = staffProfile.branchId;
    const counters = branchId
      ? await prisma.counter.findMany({
          where: { branchId, status: 'ACTIVE' },
          orderBy: { code: 'asc' },
        })
      : [];

    // Check for open shift for current staff
    const activeShift = await prisma.shift.findFirst({
      where: {
        staffId: session.userId,
        status: 'OPEN',
      },
      include: {
        counter: true,
        branch: true,
        cashDrawerCounts: true,
      },
    });

    let liveExpected: any = null;
    if (activeShift) {
      liveExpected = await calculateShiftExpectedCash(activeShift.id);
    }

    // Also check for corporate accounts for fast counter search
    const corporateAccounts = await prisma.corporateAccount.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { companyName: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: {
        staff: {
          id: session.userId,
          name: session.user.name,
          email: session.user.email,
          role: session.user.role,
          employeeCode: staffProfile.employeeCode,
          branch: staffProfile.branch,
          permissions: JSON.parse(staffProfile.permissions || '[]'),
          hasPin: Boolean(staffProfile.pinHash),
        },
        activeShift: activeShift
          ? {
              ...activeShift,
              liveExpected,
            }
          : null,
        counters,
        corporateAccounts: corporateAccounts.map((c) => ({
          ...c,
          creditLimitPaisa: c.creditLimitPaisa.toString(),
          usedCreditPaisa: c.usedCreditPaisa.toString(),
        })),
      },
    });
  } catch (error: any) {
    console.error('Error fetching counter current state:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
