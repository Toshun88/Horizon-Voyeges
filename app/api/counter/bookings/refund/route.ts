import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { verifySupervisorPin, recordCounterLedgerEntries } from '@/lib/counter/counterService';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';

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
      bookingReference,
      refundMethod = 'CASH',
      reason,
      deductionPercent = 10,
      supervisorPin,
    } = body;

    if (!bookingReference || !reason || reason.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'Booking reference and detailed cancellation reason (min 5 chars) are required' },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findUnique({
      where: { bookingReference },
      include: {
        payments: true,
        counterSale: true,
        tickets: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    if (booking.status === 'REFUNDED' || booking.status === 'CANCELLED') {
      return NextResponse.json(
        { success: false, error: 'This booking has already been cancelled and refunded' },
        { status: 400 }
      );
    }

    const totalPaisa = booking.totalAmountPaisa > 0 ? booking.totalAmountPaisa : booking.totalAmount * 100;
    const finalDeductionPercent = Math.max(0, Math.min(100, Number(deductionPercent) || 10));
    const deductionPaisa = Math.round((totalPaisa * finalDeductionPercent) / 100);
    const refundPaisa = Math.max(0, totalPaisa - deductionPaisa);

    // Fetch staff profile & limits
    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: session.userId },
    });

    const maxRefundWithoutApproval = staffProfile?.maxRefundWithoutApprovalPaisa || 200000; // ৳2,000
    let supervisorApproverId: string | null = null;

    if (refundPaisa > maxRefundWithoutApproval && session.user.role !== 'ADMIN') {
      if (!supervisorPin) {
        return NextResponse.json(
          {
            success: false,
            requiresSupervisor: true,
            error: `Refund amount (৳${(refundPaisa / 100).toFixed(
              2
            )}) exceeds your authorization limit (৳${(maxRefundWithoutApproval / 100).toFixed(
              2
            )}). Supervisor approval PIN required.`,
          },
          { status: 403 }
        );
      }

      const supervisorCheck = await verifySupervisorPin(supervisorPin, 'REFUND');
      if (!supervisorCheck.valid) {
        return NextResponse.json(
          { success: false, error: supervisorCheck.error || 'Supervisor approval denied' },
          { status: 403 }
        );
      }
      supervisorApproverId = supervisorCheck.supervisor.id;
    }

    // If refunding in CASH, verify staff has an active shift
    let activeShift: any = null;
    if (refundMethod === 'CASH') {
      activeShift = await prisma.shift.findFirst({
        where: {
          staffId: session.userId,
          status: 'OPEN',
        },
      });

      if (!activeShift) {
        return NextResponse.json(
          { success: false, error: 'Active shift required to disburse cash refund from drawer' },
          { status: 400 }
        );
      }
    }

    // Sequence Credit Note
    const todayStr = new Date().toISOString().slice(0, 7).replace('-', '');
    const refundCount = await prisma.refund.count();
    const refSeqPadded = (refundCount + 1).toString().padStart(4, '0');
    const creditNoteNumber = `CN-${todayStr}-${refSeqPadded}`;
    const refundReference = `REF-${todayStr}-${refSeqPadded}`;

    // Transactional Execution
    const refundRecord = await prisma.$transaction(async (tx) => {
      // Create Refund
      const refund = await tx.refund.create({
        data: {
          bookingId: booking.id,
          paymentId: booking.payments[0]?.id || null,
          refundReference,
          creditNoteNumber,
          amountPaisa: refundPaisa,
          deductionPaisa,
          reason: reason.trim(),
          status: 'APPROVED',
          approvedBy: supervisorApproverId || session.user.name,
          processedAt: new Date(),
        },
      });

      // Update Booking
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'REFUNDED',
          ticketingStatus: 'VOIDED',
        },
      });

      // Update Payment if exists
      if (booking.payments[0]) {
        await tx.payment.update({
          where: { id: booking.payments[0].id },
          data: {
            status: 'REFUNDED',
            refundAmount: Math.round(refundPaisa / 100),
            refundAmountPaisa: refundPaisa,
          },
        });
      }

      // If CASH tender, record CashEntry and update Shift expectedCash
      if (refundMethod === 'CASH' && activeShift) {
        await tx.cashEntry.create({
          data: {
            shiftId: activeShift.id,
            staffId: session.userId,
            type: 'REFUND_OUT',
            amountPaisa: refundPaisa,
            reference: creditNoteNumber,
            reason: `Cash refund for ${booking.bookingReference} (${reason.trim()})`,
            approverId: supervisorApproverId,
          },
        });

        await tx.shift.update({
          where: { id: activeShift.id },
          data: {
            expectedCashPaisa: { decrement: refundPaisa },
          },
        });
      }

      // Update CounterSale if exists
      if (booking.counterSale) {
        await tx.counterSale.update({
          where: { id: booking.counterSale.id },
          data: { status: 'REFUNDED' },
        });
      }

      return refund;
    });

    // Record double entry ledger
    if (activeShift) {
      await recordCounterLedgerEntries({
        bookingId: booking.id,
        shiftId: activeShift.id,
        counterId: activeShift.counterId,
        branchId: activeShift.branchId,
        type: 'REFUND',
        paymentMethod: refundMethod,
        amountPaisa: refundPaisa,
        referenceNumber: creditNoteNumber,
        description: `Refund for Booking ${booking.bookingReference}`,
        approverId: supervisorApproverId || undefined,
      });
    }

    // Re-issue document marked REFUNDED
    await DocumentGenerator.issueDocuments({
      bookingId: booking.id,
      operator: session.user.name,
      customWatermark: 'REFUNDED',
    });

    return NextResponse.json({
      success: true,
      message: `Booking ${booking.bookingReference} successfully refunded`,
      data: {
        bookingReference: booking.bookingReference,
        creditNoteNumber: refundRecord.creditNoteNumber,
        refundReference: refundRecord.refundReference,
        originalAmountBDT: totalPaisa / 100,
        deductionPercent: finalDeductionPercent,
        deductionBDT: deductionPaisa / 100,
        refundAmountBDT: refundPaisa / 100,
        refundMethod,
        approvedBy: refundRecord.approvedBy,
      },
    });
  } catch (error: any) {
    console.error('Error processing counter refund:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
