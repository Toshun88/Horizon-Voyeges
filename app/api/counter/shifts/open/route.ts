import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import {
  calculateDenominationTotalPaisa,
  verifySupervisorPin,
  recordCounterLedgerEntries,
  DenominationBreakdown,
} from '@/lib/counter/counterService';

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
    const {
      counterId,
      denominations = {},
      supervisorPin,
    }: {
      counterId: string;
      denominations: Partial<DenominationBreakdown>;
      supervisorPin?: string;
    } = body;

    if (!counterId) {
      return NextResponse.json({ success: false, error: 'Counter selection is required' }, { status: 400 });
    }

    // 1. One open shift per staff rule
    const existingStaffShift = await prisma.shift.findFirst({
      where: {
        staffId: session.userId,
        status: 'OPEN',
      },
      include: { counter: true },
    });

    if (existingStaffShift) {
      return NextResponse.json(
        {
          success: false,
          error: `You already have an open shift at ${existingStaffShift.counter.name}. Please close it first.`,
        },
        { status: 400 }
      );
    }

    // 2. Check if counter is already occupied by another staff
    const occupiedCounterShift = await prisma.shift.findFirst({
      where: {
        counterId,
        status: 'OPEN',
      },
    });

    if (occupiedCounterShift) {
      return NextResponse.json(
        {
          success: false,
          error: 'This counter terminal is currently in use by another staff member.',
        },
        { status: 400 }
      );
    }

    // Fetch counter & branch
    const counter = await prisma.counter.findUnique({
      where: { id: counterId },
      include: { branch: true },
    });

    if (!counter || counter.status !== 'ACTIVE') {
      return NextResponse.json({ success: false, error: 'Selected counter is inactive or not found' }, { status: 404 });
    }

    // Calculate opening cash float in paisa
    const openingCashPaisa = calculateDenominationTotalPaisa(denominations);

    // 3. Check previous closed shift on this counter
    const previousShift = await prisma.shift.findFirst({
      where: {
        counterId,
        status: 'CLOSED',
      },
      orderBy: { closedAt: 'desc' },
    });

    let supervisorApproverId: string | null = null;
    let approvalNotes: string | null = null;

    if (previousShift && previousShift.countedCashPaisa !== null) {
      const prevClosing = previousShift.countedCashPaisa;
      // If opening float differs from previous shift's counted closing cash
      if (prevClosing > 0 && Math.abs(prevClosing - openingCashPaisa) > 0) {
        if (!supervisorPin) {
          return NextResponse.json(
            {
              success: false,
              requiresSupervisor: true,
              error: `Opening float (৳${(openingCashPaisa / 100).toFixed(2)}) differs from previous shift close (৳${(
                prevClosing / 100
              ).toFixed(2)}). Supervisor approval PIN is required.`,
            },
            { status: 403 }
          );
        }

        const supervisorCheck = await verifySupervisorPin(supervisorPin, 'SHIFT_APPROVE');
        if (!supervisorCheck.valid) {
          return NextResponse.json(
            { success: false, error: supervisorCheck.error || 'Invalid supervisor PIN' },
            { status: 403 }
          );
        }

        supervisorApproverId = supervisorCheck.supervisor.id;
        approvalNotes = `Approved opening float variance from previous close by ${supervisorCheck.supervisor.name}`;
      }
    }

    // Create Shift in Prisma transaction
    const newShift = await prisma.$transaction(async (tx) => {
      const shift = await tx.shift.create({
        data: {
          branchId: counter.branchId,
          counterId,
          staffId: session.userId,
          status: 'OPEN',
          openingCashPaisa,
          expectedCashPaisa: openingCashPaisa,
          supervisorApproverId,
          approvalNotes,
        },
      });

      // Record opening CashDrawerCount
      await tx.cashDrawerCount.create({
        data: {
          shiftId: shift.id,
          phase: 'OPENING',
          notes1000: denominations.notes1000 || 0,
          notes500: denominations.notes500 || 0,
          notes200: denominations.notes200 || 0,
          notes100: denominations.notes100 || 0,
          notes50: denominations.notes50 || 0,
          notes20: denominations.notes20 || 0,
          notes10: denominations.notes10 || 0,
          coins5: denominations.coins5 || 0,
          coins2: denominations.coins2 || 0,
          coins1: denominations.coins1 || 0,
          totalPaisa: BigInt(openingCashPaisa),
          countedBy: session.user.name,
          verifiedBy: supervisorApproverId ? 'Supervisor Verified' : null,
        },
      });

      // Record CashEntry for drawer audit
      await tx.cashEntry.create({
        data: {
          shiftId: shift.id,
          staffId: session.userId,
          type: 'FLOAT_IN',
          amountPaisa: openingCashPaisa,
          reference: `SHIFT-OPEN-${shift.id.slice(0, 8).toUpperCase()}`,
          reason: 'Initial Opening Float',
          approverId: supervisorApproverId,
        },
      });

      return shift;
    });

    // Record double entry ledger for float
    if (openingCashPaisa > 0) {
      await recordCounterLedgerEntries({
        shiftId: newShift.id,
        counterId,
        branchId: counter.branchId,
        type: 'FLOAT_IN',
        paymentMethod: 'CASH',
        amountPaisa: openingCashPaisa,
        referenceNumber: `SHIFT-${newShift.id.slice(0, 8).toUpperCase()}`,
        description: `Shift Opening Float on ${counter.name}`,
        approverId: supervisorApproverId || undefined,
      });
    }

    const populatedShift = await prisma.shift.findUnique({
      where: { id: newShift.id },
      include: {
        counter: true,
        branch: true,
        cashDrawerCounts: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Shift opened successfully at ${counter.name}`,
      data: populatedShift,
    });
  } catch (error: any) {
    console.error('Error opening shift:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
