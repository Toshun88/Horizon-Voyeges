import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { generatePnr } from '@/lib/utils';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';
import {
  calculateChange,
  recordCounterLedgerEntries,
  verifySupervisorPin,
} from '@/lib/counter/counterService';
import { maskIdNumber } from '@/lib/crypto';
import { normalizePhone } from '@/lib/auth/validators';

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
      bookingType = 'BUS',
      item = {},
      travelers = [],
      customer = {},
      pricing = {},
      payment = {},
    } = body;

    // 1. Validate Active Shift
    const shift = await prisma.shift.findUnique({
      where: { id: shiftId },
      include: { counter: true, branch: true },
    });

    if (!shift || shift.status !== 'OPEN') {
      return NextResponse.json(
        { success: false, error: 'Cannot complete sale: Counter shift is not currently active' },
        { status: 400 }
      );
    }

    if (shift.staffId !== session.userId && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: You can only record sales in your own active shift' },
        { status: 403 }
      );
    }

    // 2. Fetch staff profile & verify discount limits
    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: session.userId },
    });

    const baseFareBDT = Number(pricing.baseFareBDT) || 0;
    const counterFeeBDT = Number(pricing.counterFeeBDT) || 0;
    const discountBDT = Number(pricing.discountBDT) || 0;
    const taxBDT = Number(pricing.taxBDT) || 0;
    const totalAmountBDT = Math.max(0, baseFareBDT + counterFeeBDT + taxBDT - discountBDT);

    const baseFarePaisa = Math.round(baseFareBDT * 100);
    const counterFeePaisa = Math.round(counterFeeBDT * 100);
    const discountPaisa = Math.round(discountBDT * 100);
    const taxPaisa = Math.round(taxBDT * 100);
    const totalAmountPaisa = Math.round(totalAmountBDT * 100);

    // Discount check
    let discountApproverId: string | null = pricing.discountApproverId || null;
    if (discountBDT > 0 && baseFareBDT > 0) {
      const discountPercent = (discountBDT / baseFareBDT) * 100;
      const maxAllowed = staffProfile?.maxDiscountPercentWithoutApproval || 5.0;

      if (discountPercent > maxAllowed && session.user.role !== 'ADMIN') {
        if (!pricing.supervisorPin && !discountApproverId) {
          return NextResponse.json(
            {
              success: false,
              requiresSupervisorDiscount: true,
              error: `Discount of ${discountPercent.toFixed(1)}% exceeds your authorization limit (${maxAllowed}%). Supervisor approval PIN required.`,
            },
            { status: 403 }
          );
        }

        if (pricing.supervisorPin) {
          const supervisorCheck = await verifySupervisorPin(pricing.supervisorPin, 'DISCOUNT_APPROVE');
          if (!supervisorCheck.valid) {
            return NextResponse.json(
              { success: false, error: supervisorCheck.error || 'Invalid supervisor authorization PIN' },
              { status: 403 }
            );
          }
          discountApproverId = supervisorCheck.supervisor.id;
        }
      }
    }

    // 3. Payment Math & Cash Change
    const paymentMethod = payment.method || 'CASH';
    const amountReceivedBDT = Number(payment.amountReceivedBDT) || totalAmountBDT;
    const amountReceivedPaisa = Math.round(amountReceivedBDT * 100);

    let changeGivenPaisa = 0;
    let changeBreakdown: any = null;

    if (paymentMethod === 'CASH') {
      const changeCalc = calculateChange(totalAmountPaisa, amountReceivedPaisa);
      if (changeCalc.insufficient) {
        return NextResponse.json(
          {
            success: false,
            error: `Tendered cash (৳${amountReceivedBDT.toFixed(2)}) is less than total due (৳${totalAmountBDT.toFixed(2)})`,
          },
          { status: 400 }
        );
      }
      changeGivenPaisa = changeCalc.changeDuePaisa;
      changeBreakdown = changeCalc.breakdown;
    }

    // 4. Corporate Credit Check
    if (paymentMethod === 'CREDIT') {
      if (!payment.corporateAccountId) {
        return NextResponse.json(
          { success: false, error: 'Corporate account selection is required for credit sales' },
          { status: 400 }
        );
      }

      const corp = await prisma.corporateAccount.findUnique({
        where: { id: payment.corporateAccountId },
      });

      if (!corp || corp.status !== 'ACTIVE') {
        return NextResponse.json(
          { success: false, error: 'Selected corporate account is inactive or not found' },
          { status: 400 }
        );
      }

      const availableCredit = corp.creditLimitPaisa - corp.usedCreditPaisa;
      if (BigInt(totalAmountPaisa) > availableCredit) {
        return NextResponse.json(
          {
            success: false,
            error: `Credit limit exceeded! Available credit: ৳${(Number(availableCredit) / 100).toFixed(2)}`,
          },
          { status: 400 }
        );
      }

      // Deduct credit
      await prisma.corporateAccount.update({
        where: { id: corp.id },
        data: {
          usedCreditPaisa: { increment: BigInt(totalAmountPaisa) },
        },
      });
    }

    // 5. Customer Record
    const rawPhone = customer.phone || '01711000000';
    const phoneNorm = normalizePhone(rawPhone);
    const customerPhone = phoneNorm.valid ? phoneNorm.e164 : rawPhone;
    const customerName = customer.name || travelers[0]?.firstName
      ? `${travelers[0]?.firstName || ''} ${travelers[0]?.lastName || ''}`.trim()
      : 'Walk-In Customer';

    let walkInCustomerId: string | null = customer.walkInCustomerId || null;
    if (!walkInCustomerId && phoneNorm.valid) {
      const walkIn = await prisma.walkInCustomer.upsert({
        where: { phone: phoneNorm.e164 },
        update: {
          name: customerName,
          email: customer.email ? customer.email.trim().toLowerCase() : undefined,
          totalBookings: { increment: 1 },
          totalSpentPaisa: { increment: BigInt(totalAmountPaisa) },
          loyaltyPoints: { increment: Math.floor(totalAmountBDT / 100) },
        },
        create: {
          phone: phoneNorm.e164,
          name: customerName,
          email: customer.email ? customer.email.trim().toLowerCase() : null,
          totalBookings: 1,
          totalSpentPaisa: BigInt(totalAmountPaisa),
          loyaltyPoints: Math.floor(totalAmountBDT / 100),
        },
      });
      walkInCustomerId = walkIn.id;
    }

    // 6. Generate PNR & Sequence Number
    const pnr = generatePnr();
    const trainMode = (process.env.TRAIN_BOOKING_MODE || 'assisted').toLowerCase();
    const ticketingStatus =
      bookingType === 'TRAIN' && trainMode === 'assisted' ? 'PENDING_OFFICIAL_ISSUANCE' : 'ISSUED';

    const countSalesToday = await prisma.counterSale.count();
    const saleSeqPadded = (countSalesToday + 1).toString().padStart(4, '0');
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const saleNumber = `CS-${todayStr}-${saleSeqPadded}`;

    const maskedTravelers = Array.isArray(travelers)
      ? travelers.map((t: any) => ({
          ...t,
          nidNumber: t.nidNumber ? maskIdNumber(t.nidNumber) : undefined,
          passportNumber: t.passportNumber ? maskIdNumber(t.passportNumber) : undefined,
        }))
      : [];

    // 7. Atomic Transaction: Booking, Payment, CounterSale, CashEntry
    const result = await prisma.$transaction(async (tx) => {
      // Create Booking
      const booking = await tx.booking.create({
        data: {
          bookingReference: pnr,
          bookingType,
          userId: session.userId,
          guestName: customerName,
          guestPhone: customerPhone,
          guestEmail: (customer.email || 'counter.sale@horizonvoyages.com').toLowerCase(),
          status: 'CONFIRMED',
          ticketingStatus,
          totalAmount: totalAmountBDT,
          totalAmountPaisa,
          discountAmount: discountBDT,
          taxAmount: taxBDT,
          convenienceFee: counterFeeBDT,
          gatewayFeePaisa: counterFeePaisa,
          currency: 'BDT',
          items: {
            create: [
              {
                itemType: bookingType,
                title:
                  item.title ||
                  item.operator ||
                  item.trainName ||
                  item.airlineName ||
                  item.hotelName ||
                  `${bookingType} Counter Ticket`,
                description: item.description || `Issued at ${shift.counter.name} (${shift.branch.name})`,
                detailsJson: JSON.stringify({
                  item,
                  travelers: maskedTravelers,
                  counterSaleNumber: saleNumber,
                  shiftId: shift.id,
                  counterCode: shift.counter.code,
                }),
              },
            ],
          },
        },
      });

      // Create Payment
      const paymentTxId = payment.gatewayRef || `POS-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const paymentRecord = await tx.payment.create({
        data: {
          bookingId: booking.id,
          method: paymentMethod,
          transactionId: paymentTxId,
          gatewayRef: payment.gatewayRef || null,
          gatewayName: paymentMethod === 'CASH' ? 'OFFICE' : paymentMethod.startsWith('BKASH') ? 'BKASH' : paymentMethod.startsWith('NAGAD') ? 'NAGAD' : 'POS_TERMINAL',
          amount: totalAmountBDT,
          amountPaisa: totalAmountPaisa,
          gatewayFeePaisa: counterFeePaisa,
          status: 'PAID',
          currency: 'BDT',
        },
      });

      // Create CounterSale
      const counterSale = await tx.counterSale.create({
        data: {
          saleNumber,
          shiftId: shift.id,
          counterId: shift.counterId,
          staffId: session.userId,
          bookingId: booking.id,
          paymentMethod,
          amountReceivedPaisa,
          changeGivenPaisa,
          counterFeePaisa,
          discountPaisa,
          discountReason: pricing.discountReason || null,
          discountApproverId,
          customerPhone,
          customerName,
          walkInCustomerId,
          status: 'COMPLETED',
        },
      });

      // If CASH tender, log CashEntry & increment Shift expectedCashPaisa
      if (paymentMethod === 'CASH') {
        const netCashPaisa = amountReceivedPaisa - changeGivenPaisa;
        await tx.cashEntry.create({
          data: {
            shiftId: shift.id,
            staffId: session.userId,
            type: 'SALE_IN',
            amountPaisa: netCashPaisa,
            reference: saleNumber,
            reason: `Cash ticket sale ${booking.bookingReference}`,
          },
        });

        await tx.shift.update({
          where: { id: shift.id },
          data: {
            expectedCashPaisa: { increment: netCashPaisa },
          },
        });
      }

      // Calculate Staff Commission
      let commRate = staffProfile?.commissionRatePercent || 1.5;
      let commPaisa = 0;
      if (bookingType === 'TRAIN') {
        commPaisa = 2000; // Fixed ৳20 per train booking
      } else {
        const rates: Record<string, number> = {
          BUS: 2.0,
          LAUNCH: 2.0,
          FLIGHT: 1.0,
          HOTEL: 3.0,
          PACKAGE: 4.0,
          VISA: 5.0,
          OTHER: 1.5,
        };
        commRate = rates[bookingType] || commRate;
        commPaisa = Math.round((baseFarePaisa * commRate) / 100);
      }

      const payoutMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"
      await tx.commissionRecord.create({
        data: {
          staffId: session.userId,
          counterSaleId: counterSale.id,
          bookingId: booking.id,
          productType: bookingType,
          baseAmountPaisa: baseFarePaisa,
          ratePercent: commRate,
          commissionPaisa: commPaisa,
          payoutMonth,
          status: 'PENDING',
        },
      });

      return { booking, payment: paymentRecord, counterSale };
    });

    // 8. Generate Fiscal Invoice & Product Ticket / Voucher
    const invoice = await DocumentGenerator.generateInvoice(result.booking.id);
    const document = await DocumentGenerator.issueDocuments({
      bookingId: result.booking.id,
      operator: `${session.user.name} (${shift.counter.code})`,
    });

    // 9. Record Double-Entry Ledger
    await recordCounterLedgerEntries({
      bookingId: result.booking.id,
      paymentId: result.payment.id,
      shiftId: shift.id,
      counterId: shift.counterId,
      branchId: shift.branchId,
      type: 'SALE',
      paymentMethod,
      amountPaisa: totalAmountPaisa,
      serviceFeePaisa: counterFeePaisa,
      vatPaisa: taxPaisa,
      referenceNumber: result.counterSale.saleNumber,
      description: `${bookingType} Sale ${result.booking.bookingReference}`,
      approverId: discountApproverId || undefined,
    });

    return NextResponse.json({
      success: true,
      message: 'Sale completed successfully',
      data: {
        saleNumber: result.counterSale.saleNumber,
        bookingReference: result.booking.bookingReference,
        bookingType,
        totalAmountBDT,
        totalAmountPaisa,
        paymentMethod,
        amountReceivedBDT,
        changeDueBDT: changeGivenPaisa / 100,
        changeBreakdown,
        customerName,
        customerPhone,
        invoiceNumber: invoice.invoiceNumber,
        ticketNumber: document.ticketNumber,
        verificationCode: document.verificationCode,
        qrPayload: document.qrPayload,
        issuerStatement: document.issuerStatement,
        watermark: document.watermark,
        htmlSnapshot: document.htmlSnapshot,
        ticketDocument: document,
      },
    });
  } catch (error: any) {
    console.error('Error completing counter sale:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
