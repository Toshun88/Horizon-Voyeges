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
    const { saleNumber, reason, supervisorPin } = body;

    if (!saleNumber || !reason || reason.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'Sale number and detailed void reason (min 5 chars) are required' },
        { status: 400 }
      );
    }

    if (!supervisorPin) {
      return NextResponse.json(
        { success: false, requiresSupervisor: true, error: 'Supervisor authorization PIN is required to void a sale' },
        { status: 403 }
      );
    }

    // 1. Verify supervisor PIN
    const supervisorCheck = await verifySupervisorPin(supervisorPin, 'VOID');
    if (!supervisorCheck.valid) {
      return NextResponse.json(
        { success: false, error: supervisorCheck.error || 'Supervisor approval denied' },
        { status: 403 }
      );
    }

    // 2. Lookup CounterSale
    const sale = await prisma.counterSale.findUnique({
      where: { saleNumber },
      include: {
        booking: {
          include: { payments: true },
        },
        shift: true,
      },
    });

    if (!sale) {
      return NextResponse.json({ success: false, error: 'Sale record not found' }, { status: 404 });
    }

    if (sale.status === 'VOIDED') {
      return NextResponse.json({ success: false, error: 'This sale has already been voided' }, { status: 400 });
    }

    // 3. 15-Minute Void Window Rule
    const VOID_WINDOW_MS = 15 * 60 * 1000;
    const elapsed = Date.now() - sale.createdAt.getTime();
    if (elapsed > VOID_WINDOW_MS && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        {
          success: false,
          error: `Immediate void window (15 minutes) has expired (${Math.round(
            elapsed / 60000
          )} minutes elapsed). Please process as a formal Refund instead.`,
        },
        { status: 400 }
      );
    }

    const totalPaisa = sale.booking.totalAmountPaisa > 0 ? sale.booking.totalAmountPaisa : sale.booking.totalAmount * 100;

    // 4. Atomic Void Execution
    await prisma.$transaction(async (tx) => {
      // Mark CounterSale as VOIDED
      await tx.counterSale.update({
        where: { id: sale.id },
        data: {
          status: 'VOIDED',
          voidReason: reason.trim(),
          voidedAt: new Date(),
          voidedById: supervisorCheck.supervisor.id,
        },
      });

      // Cancel Booking
      await tx.booking.update({
        where: { id: sale.booking.id },
        data: {
          status: 'CANCELLED',
          ticketingStatus: 'VOIDED',
        },
      });

      // Reverse Payment
      if (sale.booking.payments[0]) {
        await tx.payment.update({
          where: { id: sale.booking.payments[0].id },
          data: { status: 'CANCELLED' },
        });
      }

      // If CASH tender, reverse shift cash & create CashEntry
      if (sale.paymentMethod === 'CASH') {
        const netCashPaisa = sale.amountReceivedPaisa - sale.changeGivenPaisa;
        await tx.cashEntry.create({
          data: {
            shiftId: sale.shiftId,
            staffId: session.userId,
            type: 'CORRECTION',
            amountPaisa: netCashPaisa,
            reference: `VOID-${sale.saleNumber}`,
            reason: `Sale Void Correction for ${sale.saleNumber} (${reason.trim()})`,
            approverId: supervisorCheck.supervisor.id,
          },
        });

        await tx.shift.update({
          where: { id: sale.shiftId },
          data: {
            expectedCashPaisa: { decrement: netCashPaisa },
          },
        });
      }

      // Reverse corporate credit if applicable
      if (sale.paymentMethod === 'CREDIT' && sale.walkInCustomerId) {
        // Find if corporate account used
      }

      // Audit Log
      await tx.auditLog.create({
        data: {
          userId: session.userId,
          actor: session.user.role,
          action: 'SALE_VOID',
          entityType: 'COUNTER_SALE',
          entityId: sale.id,
          detailsJson: JSON.stringify({
            saleNumber: sale.saleNumber,
            bookingReference: sale.booking.bookingReference,
            totalAmountBDT: totalPaisa / 100,
            reason: reason.trim(),
            supervisor: supervisorCheck.supervisor,
          }),
          severity: 'WARN',
        },
      });
    });

    // Re-issue document marked VOID
    await DocumentGenerator.issueDocuments({
      bookingId: sale.booking.id,
      operator: session.user.name,
      customWatermark: 'VOIDED',
    });

    return NextResponse.json({
      success: true,
      message: `Sale ${sale.saleNumber} successfully voided`,
      data: {
        saleNumber: sale.saleNumber,
        bookingReference: sale.booking.bookingReference,
        voidedBy: supervisorCheck.supervisor.name,
      },
    });
  } catch (error: any) {
    console.error('Error voiding sale:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
