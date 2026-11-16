import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import {
  calculateDenominationTotalPaisa,
  calculateShiftExpectedCash,
  verifySupervisorPin,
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
      shiftId,
      denominations = {},
      closingNotes,
      varianceReason,
      supervisorPin,
    }: {
      shiftId: string;
      denominations: Partial<DenominationBreakdown>;
      closingNotes?: string;
      varianceReason?: string;
      supervisorPin?: string;
    } = body;

    if (!shiftId) {
      return NextResponse.json({ success: false, error: 'Shift ID is required' }, { status: 400 });
    }

    const shift = await prisma.shift.findUnique({
      where: { id: shiftId },
      include: { counter: true, branch: true },
    });

    if (!shift || shift.status !== 'OPEN') {
      return NextResponse.json({ success: false, error: 'Active open shift not found' }, { status: 404 });
    }

    // Authorization: staff member who opened it or ADMIN
    if (shift.staffId !== session.userId && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: You can only close your own shift' },
        { status: 403 }
      );
    }

    // 1. Non-Negotiable Check: A shift cannot be closed with unfinished bookings or active seat holds
    const activeHolds = await prisma.booking.findMany({
      where: {
        userId: session.userId,
        status: { in: ['DRAFT', 'SEAT_HELD', 'PAYMENT_PENDING'] },
        holdExpiresAt: { gt: new Date() },
      },
    });

    if (activeHolds.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot close shift: There are ${activeHolds.length} unfinished bookings with active seat holds. Please complete or cancel them first.`,
        },
        { status: 400 }
      );
    }

    // 2. Count cash in drawer
    const countedCashPaisa = calculateDenominationTotalPaisa(denominations);

    // 3. Calculate expected cash
    const shiftSummary = await calculateShiftExpectedCash(shiftId);
    const expectedCashPaisa = shiftSummary.expectedCashPaisa;

    // 4. Calculate variance (Counted - Expected)
    const variancePaisa = countedCashPaisa - expectedCashPaisa;

    // If variance is non-zero, a reason is mandatory
    if (variancePaisa !== 0 && (!varianceReason || varianceReason.trim().length < 5)) {
      return NextResponse.json(
        {
          success: false,
          requiresReason: true,
          error: `Cash variance detected (৳${(variancePaisa / 100).toFixed(2)}). A detailed explanation reason is required.`,
        },
        { status: 400 }
      );
    }

    // If absolute variance exceeds BDT 500 (50,000 paisa), supervisor PIN sign-off is mandatory
    const VARIANCE_THRESHOLD_PAISA = 50000; // ৳500
    let supervisorApproverId: string | null = null;

    if (Math.abs(variancePaisa) > VARIANCE_THRESHOLD_PAISA) {
      if (!supervisorPin) {
        return NextResponse.json(
          {
            success: false,
            requiresSupervisor: true,
            error: `High cash variance (|৳${(variancePaisa / 100).toFixed(2)}| > ৳500). Supervisor approval PIN is required to close this shift.`,
          },
          { status: 403 }
        );
      }

      const supervisorCheck = await verifySupervisorPin(supervisorPin, 'SHIFT_APPROVE');
      if (!supervisorCheck.valid) {
        return NextResponse.json(
          { success: false, error: supervisorCheck.error || 'Invalid supervisor authorization PIN' },
          { status: 403 }
        );
      }
      supervisorApproverId = supervisorCheck.supervisor.id;
    }

    // Close Shift in transaction
    const closedShift = await prisma.$transaction(async (tx) => {
      // Record closing CashDrawerCount
      await tx.cashDrawerCount.create({
        data: {
          shiftId: shift.id,
          phase: 'CLOSING',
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
          totalPaisa: BigInt(countedCashPaisa),
          countedBy: session.user.name,
          verifiedBy: supervisorApproverId ? 'Supervisor Approved' : null,
        },
      });

      // Update shift
      const updated = await tx.shift.update({
        where: { id: shiftId },
        data: {
          status: 'CLOSED',
          closedAt: new Date(),
          expectedCashPaisa,
          countedCashPaisa,
          variancePaisa,
          varianceReason: variancePaisa !== 0 ? varianceReason : null,
          supervisorApproverId,
          closingNotes: closingNotes || null,
        },
        include: {
          counter: true,
          branch: true,
          cashDrawerCounts: true,
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: 'Shift closed successfully',
      data: {
        shift: closedShift,
        summary: {
          ...shiftSummary,
          countedCashPaisa,
          variancePaisa,
        },
      },
    });
  } catch (error: any) {
    console.error('Error closing shift:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
