import crypto from 'crypto';
import prisma from '@/lib/prisma';

export interface DenominationBreakdown {
  notes1000: number;
  notes500: number;
  notes200: number;
  notes100: number;
  notes50: number;
  notes20: number;
  notes10: number;
  coins5: number;
  coins2: number;
  coins1: number;
}

export const DENOMINATION_VALUES = {
  notes1000: 1000,
  notes500: 500,
  notes200: 200,
  notes100: 100,
  notes50: 50,
  notes20: 20,
  notes10: 10,
  coins5: 5,
  coins2: 2,
  coins1: 1,
} as const;

/**
 * Calculates total in paisa (1 BDT = 100 Paisa) from physical denomination counts
 */
export function calculateDenominationTotalPaisa(d: Partial<DenominationBreakdown>): number {
  let bdt = 0;
  bdt += (d.notes1000 || 0) * 1000;
  bdt += (d.notes500 || 0) * 500;
  bdt += (d.notes200 || 0) * 200;
  bdt += (d.notes100 || 0) * 100;
  bdt += (d.notes50 || 0) * 50;
  bdt += (d.notes20 || 0) * 20;
  bdt += (d.notes10 || 0) * 10;
  bdt += (d.coins5 || 0) * 5;
  bdt += (d.coins2 || 0) * 2;
  bdt += (d.coins1 || 0) * 1;
  return bdt * 100; // Integer Paisa
}

/**
 * Calculates change due and optimal denomination dispensing breakdown
 */
export function calculateChange(
  amountDuePaisa: number,
  amountReceivedPaisa: number
): {
  changeDuePaisa: number;
  changeDueBDT: number;
  breakdown: DenominationBreakdown;
  exact: boolean;
  insufficient: boolean;
} {
  if (amountReceivedPaisa < amountDuePaisa) {
    return {
      changeDuePaisa: 0,
      changeDueBDT: 0,
      breakdown: {
        notes1000: 0,
        notes500: 0,
        notes200: 0,
        notes100: 0,
        notes50: 0,
        notes20: 0,
        notes10: 0,
        coins5: 0,
        coins2: 0,
        coins1: 0,
      },
      exact: false,
      insufficient: true,
    };
  }

  const changePaisa = amountReceivedPaisa - amountDuePaisa;
  let remainingBDT = Math.floor(changePaisa / 100);

  const breakdown: DenominationBreakdown = {
    notes1000: 0,
    notes500: 0,
    notes200: 0,
    notes100: 0,
    notes50: 0,
    notes20: 0,
    notes10: 0,
    coins5: 0,
    coins2: 0,
    coins1: 0,
  };

  const denoms: Array<{ key: keyof DenominationBreakdown; val: number }> = [
    { key: 'notes1000', val: 1000 },
    { key: 'notes500', val: 500 },
    { key: 'notes200', val: 200 },
    { key: 'notes100', val: 100 },
    { key: 'notes50', val: 50 },
    { key: 'notes20', val: 20 },
    { key: 'notes10', val: 10 },
    { key: 'coins5', val: 5 },
    { key: 'coins2', val: 2 },
    { key: 'coins1', val: 1 },
  ];

  for (const d of denoms) {
    if (remainingBDT >= d.val) {
      const count = Math.floor(remainingBDT / d.val);
      breakdown[d.key] = count;
      remainingBDT %= d.val;
    }
  }

  return {
    changeDuePaisa: changePaisa,
    changeDueBDT: changePaisa / 100,
    breakdown,
    exact: changePaisa === 0,
    insufficient: false,
  };
}

/**
 * Hashes a 4-digit PIN using scrypt
 */
export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
  return `$scrypt$N=16384,r=8,p=1$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/**
 * Verifies 4-digit PIN against stored scrypt hash
 */
export function verifyPin(pin: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith('$scrypt$')) return false;
  try {
    const parts = storedHash.split('$');
    if (parts.length !== 5) return false;
    const salt = Buffer.from(parts[3], 'hex');
    const expected = Buffer.from(parts[4], 'hex');
    const actual = crypto.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

/**
 * Verifies staff member's quick PIN
 */
export async function verifyStaffPin(userId: string, pin: string): Promise<boolean> {
  const profile = await prisma.staffProfile.findUnique({
    where: { userId },
  });
  if (!profile || !profile.pinHash) return false;
  return verifyPin(pin, profile.pinHash);
}

/**
 * Verifies supervisor PIN for approval (admin or staff with DISCOUNT_APPROVE/SHIFT_APPROVE permission)
 */
export async function verifySupervisorPin(
  pin: string,
  requiredPermission: string = 'SHIFT_APPROVE'
): Promise<{ valid: boolean; supervisor?: any; error?: string }> {
  // Look up staff profiles with admin role or required permission
  const profiles = await prisma.staffProfile.findMany({
    include: { user: true },
  });

  for (const profile of profiles) {
    if (!profile.pinHash) continue;
    if (verifyPin(pin, profile.pinHash)) {
      let perms: string[] = [];
      try {
        perms = JSON.parse(profile.permissions || '[]');
      } catch {
        perms = [];
      }

      const isAdmin = profile.user.role === 'ADMIN';
      const hasPerm = perms.includes(requiredPermission) || perms.includes('ADMIN');

      if (isAdmin || hasPerm) {
        return {
          valid: true,
          supervisor: {
            id: profile.userId,
            name: profile.user.name,
            email: profile.user.email,
            employeeCode: profile.employeeCode,
            role: profile.user.role,
          },
        };
      }
    }
  }

  return { valid: false, error: 'Invalid supervisor PIN or insufficient authorization' };
}

/**
 * Computes live expected cash balance for an active shift
 */
export async function calculateShiftExpectedCash(shiftId: string): Promise<{
  openingCashPaisa: number;
  cashSalesPaisa: number;
  nonCashSalesPaisa: number;
  totalSalesPaisa: number;
  cashRefundsPaisa: number;
  cashDropsPaisa: number;
  floatInPaisa: number;
  expectedCashPaisa: number;
  salesCount: number;
  refundsCount: number;
}> {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: {
      counterSales: {
        where: { status: { in: ['COMPLETED', 'REFUNDED'] } },
        include: { booking: true },
      },
      cashEntries: true,
    },
  });

  if (!shift) {
    throw new Error(`Shift ${shiftId} not found`);
  }

  const openingCashPaisa = shift.openingCashPaisa;
  let cashSalesPaisa = 0;
  let nonCashSalesPaisa = 0;
  let salesCount = 0;

  for (const sale of shift.counterSales) {
    if (sale.status === 'COMPLETED' || sale.status === 'REFUNDED') {
      const salePaisa = sale.booking.totalAmountPaisa > 0
        ? sale.booking.totalAmountPaisa
        : Math.round(sale.booking.totalAmount * 100);

      if (sale.paymentMethod === 'CASH') {
        cashSalesPaisa += salePaisa;
      } else {
        nonCashSalesPaisa += salePaisa;
      }
      salesCount++;
    }
  }

  let floatInPaisa = 0;
  let cashDropsPaisa = 0;
  let cashRefundsPaisa = 0;
  let refundsCount = 0;

  for (const entry of shift.cashEntries) {
    if (entry.type === 'FLOAT_IN' && entry.amountPaisa !== openingCashPaisa) {
      floatInPaisa += entry.amountPaisa;
    } else if (entry.type === 'DROP_OUT') {
      cashDropsPaisa += entry.amountPaisa;
    } else if (entry.type === 'REFUND_OUT') {
      cashRefundsPaisa += entry.amountPaisa;
      refundsCount++;
    }
  }

  const expectedCashPaisa = openingCashPaisa + cashSalesPaisa + floatInPaisa - cashRefundsPaisa - cashDropsPaisa;

  return {
    openingCashPaisa,
    cashSalesPaisa,
    nonCashSalesPaisa,
    totalSalesPaisa: cashSalesPaisa + nonCashSalesPaisa,
    cashRefundsPaisa,
    cashDropsPaisa,
    floatInPaisa,
    expectedCashPaisa,
    salesCount,
    refundsCount,
  };
}

/**
 * Creates balanced double-entry accounting records in LedgerEntry for counter transactions
 */
export async function recordCounterLedgerEntries(params: {
  bookingId?: string;
  paymentId?: string;
  shiftId: string;
  counterId: string;
  branchId?: string;
  type: 'SALE' | 'REFUND' | 'CASH_DROP' | 'FLOAT_IN' | 'VOID';
  paymentMethod: string;
  amountPaisa: number;
  serviceFeePaisa?: number;
  vatPaisa?: number;
  referenceNumber: string;
  description: string;
  approverId?: string;
}): Promise<void> {
  const {
    bookingId,
    paymentId,
    shiftId,
    counterId,
    branchId,
    type,
    paymentMethod,
    amountPaisa,
    serviceFeePaisa = 0,
    vatPaisa = 0,
    referenceNumber,
    description,
    approverId,
  } = params;

  const baseRevenuePaisa = amountPaisa - serviceFeePaisa - vatPaisa;

  if (type === 'SALE') {
    // Debit Asset: CASH_DRAWER, MFS_CLEARING, or POS_CLEARING
    const debitAccount =
      paymentMethod === 'CASH'
        ? 'CASH_DRAWER'
        : paymentMethod.startsWith('BKASH') || paymentMethod.startsWith('NAGAD')
        ? 'MFS_CLEARING'
        : paymentMethod === 'CREDIT'
        ? 'ACCOUNTS_RECEIVABLE'
        : 'POS_CLEARING';

    await prisma.ledgerEntry.create({
      data: {
        bookingId: bookingId || null,
        paymentId: paymentId || null,
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: debitAccount,
        entryType: 'DEBIT',
        amountPaisa,
        referenceNumber,
        description: `Counter Sale received via ${paymentMethod} (${description})`,
        approverId: approverId || null,
      },
    });

    // Credit Revenue: SALES_REVENUE
    await prisma.ledgerEntry.create({
      data: {
        bookingId: bookingId || null,
        paymentId: paymentId || null,
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: 'SALES_REVENUE',
        entryType: 'CREDIT',
        amountPaisa: baseRevenuePaisa,
        referenceNumber,
        description: `Travel Product Fare Revenue (${description})`,
      },
    });

    // Credit Service Fee Income if applicable
    if (serviceFeePaisa > 0) {
      await prisma.ledgerEntry.create({
        data: {
          bookingId: bookingId || null,
          paymentId: paymentId || null,
          branchId: branchId || null,
          counterId,
          shiftId,
          accountType: 'SERVICE_FEE_INCOME',
          entryType: 'CREDIT',
          amountPaisa: serviceFeePaisa,
          referenceNumber,
          description: `Counter Booking Convenience Fee (${referenceNumber})`,
        },
      });
    }

    // Credit VAT Payable if applicable
    if (vatPaisa > 0) {
      await prisma.ledgerEntry.create({
        data: {
          bookingId: bookingId || null,
          paymentId: paymentId || null,
          branchId: branchId || null,
          counterId,
          shiftId,
          accountType: 'VAT_PAYABLE',
          entryType: 'CREDIT',
          amountPaisa: vatPaisa,
          referenceNumber,
          description: `Government VAT Collected (${referenceNumber})`,
        },
      });
    }
  } else if (type === 'REFUND') {
    // Debit REFUNDS_PAYABLE or SALES_REVENUE
    await prisma.ledgerEntry.create({
      data: {
        bookingId: bookingId || null,
        paymentId: paymentId || null,
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: 'REFUNDS_PAYABLE',
        entryType: 'DEBIT',
        amountPaisa,
        referenceNumber,
        description: `Customer Refund Reversal (${description})`,
        approverId: approverId || null,
      },
    });

    // Credit CASH_DRAWER or MFS_CLEARING
    const creditAccount = paymentMethod === 'CASH' ? 'CASH_DRAWER' : 'MFS_CLEARING';
    await prisma.ledgerEntry.create({
      data: {
        bookingId: bookingId || null,
        paymentId: paymentId || null,
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: creditAccount,
        entryType: 'CREDIT',
        amountPaisa,
        referenceNumber,
        description: `Cash/Tender Refund Disbursed (${referenceNumber})`,
        approverId: approverId || null,
      },
    });
  } else if (type === 'CASH_DROP') {
    // Staff moves cash from drawer to branch safe / bank deposit
    await prisma.ledgerEntry.create({
      data: {
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: 'BRANCH_SAFE',
        entryType: 'DEBIT',
        amountPaisa,
        referenceNumber,
        description: `Midday Cash Drop / Bank Deposit Transfer (${description})`,
        approverId: approverId || null,
      },
    });

    await prisma.ledgerEntry.create({
      data: {
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: 'CASH_DRAWER',
        entryType: 'CREDIT',
        amountPaisa,
        referenceNumber,
        description: `Cash Drop from Counter Drawer (${referenceNumber})`,
        approverId: approverId || null,
      },
    });
  } else if (type === 'FLOAT_IN') {
    // Initial cash float into drawer
    await prisma.ledgerEntry.create({
      data: {
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: 'CASH_DRAWER',
        entryType: 'DEBIT',
        amountPaisa,
        referenceNumber,
        description: `Opening Cash Float Input (${description})`,
        approverId: approverId || null,
      },
    });

    await prisma.ledgerEntry.create({
      data: {
        branchId: branchId || null,
        counterId,
        shiftId,
        accountType: 'BRANCH_SAFE',
        entryType: 'CREDIT',
        amountPaisa,
        referenceNumber,
        description: `Cash Float Disbursed to Drawer (${referenceNumber})`,
        approverId: approverId || null,
      },
    });
  }
}
