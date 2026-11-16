import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth/session';
import prisma from '@/lib/prisma';
import { CounterPOSClient } from './CounterPOSClient';

export const metadata = {
  title: 'Staff Counter POS | Horizon Voyages',
  description: 'Fast Point-of-Sale ticketing, cash handling, and shift accounting terminal for Horizon Voyages branch counters',
};

export default async function CounterPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect('/admin/login?redirect=/counter');
  }

  if (!['STAFF', 'ADMIN'].includes(session.user.role)) {
    redirect('/account');
  }

  // 1. Fetch Staff Profile with Branch
  let staffProfile = await prisma.staffProfile.findUnique({
    where: { userId: session.userId },
    include: { branch: true },
  });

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

  // 2. Fetch Available Counters in Branch
  const branchId = staffProfile.branchId;
  const counters = branchId
    ? await prisma.counter.findMany({
        where: { branchId, status: 'ACTIVE' },
        orderBy: { code: 'asc' },
      })
    : [];

  // 3. Fetch Active Shift for Staff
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

  // 4. Fetch Active Corporate Accounts for B2B Credit
  const corporateAccounts = await prisma.corporateAccount.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { companyName: 'asc' },
  });

  const initialState = {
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
          id: activeShift.id,
          counterId: activeShift.counterId,
          counter: activeShift.counter,
          branch: activeShift.branch,
          openingCashPaisa: activeShift.openingCashPaisa,
          expectedCashPaisa: activeShift.expectedCashPaisa,
          status: activeShift.status,
          openedAt: activeShift.openedAt.toISOString(),
        }
      : null,
    counters: counters.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      printerType: c.printerType,
    })),
    corporateAccounts: corporateAccounts.map((corp) => ({
      id: corp.id,
      accountCode: corp.accountCode,
      companyName: corp.companyName,
      creditLimitPaisa: corp.creditLimitPaisa.toString(),
      usedCreditPaisa: corp.usedCreditPaisa.toString(),
    })),
  };

  return <CounterPOSClient initialState={initialState} />;
}
