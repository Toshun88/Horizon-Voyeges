/**
 * lib/paymentStateMachine.ts
 * Enterprise Payment State Machine with integer paisa precision (BDT * 100),
 * strict transition enforcement, audit logging, anti-tampering guards, and
 * synchronized Booking state transitions across all travel products.
 */

import prisma from '@/lib/prisma';
import { redactPayload } from '@/lib/crypto';

export type PaymentStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'DISPUTED';

export type BookingStatus =
  | 'DRAFT'
  | 'SEAT_HELD'
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'TICKET_PENDING'
  | 'TICKETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

const VALID_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  INITIATED: ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PENDING: ['PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PAID: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'DISPUTED'],
  REFUND_PENDING: ['PARTIALLY_REFUNDED', 'REFUNDED', 'PAID'], // PAID if refund rejected
  PARTIALLY_REFUNDED: ['REFUND_PENDING', 'REFUNDED', 'DISPUTED'],
  DISPUTED: ['PAID', 'REFUNDED'],
  FAILED: [], // Terminal
  CANCELLED: [], // Terminal
  EXPIRED: [], // Terminal
  REFUNDED: [], // Terminal
};

export interface TransitionOptions {
  paymentId: string;
  targetStatus: PaymentStatus;
  reason: string;
  operator?: 'SYSTEM' | 'WEBHOOK' | 'ADMIN' | 'USER';
  gatewayRef?: string;
  valId?: string;
  bankTranId?: string;
  cardType?: string;
  cardBrand?: string;
  cardIssuer?: string;
  cardIssuerCountry?: string;
  storeAmountPaisa?: number;
  riskLevel?: string;
  rawPayload?: any;
  refundAmountPaisa?: number;
  gatewayFeePaisa?: number;
}

export interface TransitionResult {
  success: boolean;
  isIdempotent?: boolean;
  error?: string;
  payment?: any;
}

export class PaymentStateMachine {
  /**
   * Helper to convert BDT to integer Paisa (BDT * 100)
   */
  static bdtToPaisa(bdt: number): number {
    return Math.round(bdt * 100);
  }

  /**
   * Helper to convert integer Paisa to BDT
   */
  static paisaToBDT(paisa: number): number {
    return Math.round(paisa) / 100;
  }

  /**
   * Attempts transition of a payment to a new state with full transactional integrity.
   */
  static async transition(options: TransitionOptions): Promise<TransitionResult> {
    const {
      paymentId,
      targetStatus,
      reason,
      operator = 'SYSTEM',
      gatewayRef,
      rawPayload,
      refundAmountPaisa = 0,
      gatewayFeePaisa = 0,
    } = options;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { booking: true },
    });

    if (!payment) {
      return { success: false, error: `Payment record ${paymentId} not found` };
    }

    const currentStatus = payment.status as PaymentStatus;

    // 1. Idempotency check: if target status is same as current status
    if (currentStatus === targetStatus) {
      return {
        success: true,
        isIdempotent: true,
        payment,
      };
    }

    // 2. Transition validity check
    const allowed = VALID_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(targetStatus)) {
      const err = `Invalid payment transition from ${currentStatus} to ${targetStatus}`;
      console.warn(`[PaymentStateMachine] ${err} for payment ${paymentId}`);
      return { success: false, error: err };
    }

    // 3. Financial anti-tampering verification before marking PAID
    if (targetStatus === 'PAID') {
      const bookingTotalPaisa = payment.booking.totalAmountPaisa > 0
        ? payment.booking.totalAmountPaisa
        : this.bdtToPaisa(payment.booking.totalAmount);

      const paymentAmountPaisa = payment.amountPaisa > 0
        ? payment.amountPaisa
        : this.bdtToPaisa(payment.amount);

      if (paymentAmountPaisa !== bookingTotalPaisa) {
        const errorMsg = `Amount tampering detected: payment amount (${paymentAmountPaisa} paisa) does not match booking total (${bookingTotalPaisa} paisa)`;
        console.error(`[PaymentStateMachine] CRITICAL: ${errorMsg}`);

        // Mark as FAILED with HIGH risk
        await prisma.payment.update({
          where: { id: paymentId },
          data: {
            status: 'FAILED',
            riskLevel: 'HIGH_TAMPER_SUSPECT',
            gatewayResponseJson: JSON.stringify(redactPayload(rawPayload)),
          },
        });

        await prisma.paymentLog.create({
          data: {
            paymentId,
            fromStatus: currentStatus,
            toStatus: 'FAILED',
            reason: errorMsg,
            operator,
            rawPayload: JSON.stringify(redactPayload(rawPayload)),
          },
        });

        return { success: false, error: errorMsg };
      }
    }

    // 4. Execute atomic state transition and side-effects in Prisma transaction
    const updatedPayment = await prisma.$transaction(async (tx) => {
      // Check duplicate payment constraint: Ensure no other payment for this booking is already PAID
      if (targetStatus === 'PAID') {
        const existingPaid = await tx.payment.findFirst({
          where: {
            bookingId: payment.bookingId,
            status: 'PAID',
            id: { not: paymentId },
          },
        });

        if (existingPaid) {
          throw new Error(
            `Duplicate payment blocked: Booking ${payment.booking.bookingReference} already has confirmed payment ${existingPaid.transactionId}.`
          );
        }
      }

      // Calculate cumulative refunds
      const currentRefundPaisa = payment.refundAmountPaisa || this.bdtToPaisa(payment.refundAmount || 0);
      const newRefundPaisa = currentRefundPaisa + refundAmountPaisa;
      const newRefundBDT = Math.round(newRefundPaisa / 100);

      const {
        valId,
        bankTranId,
        cardType,
        cardBrand,
        cardIssuer,
        cardIssuerCountry,
        storeAmountPaisa,
        riskLevel,
      } = options;

      const updated = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: targetStatus,
          gatewayRef: gatewayRef || valId || payment.gatewayRef,
          valId: valId || payment.valId,
          bankTranId: bankTranId || payment.bankTranId,
          cardType: cardType || payment.cardType,
          cardBrand: cardBrand || payment.cardBrand,
          cardIssuer: cardIssuer || payment.cardIssuer,
          cardIssuerCountry: cardIssuerCountry || payment.cardIssuerCountry,
          storeAmountPaisa: storeAmountPaisa !== undefined ? storeAmountPaisa : payment.storeAmountPaisa,
          riskLevel: riskLevel || payment.riskLevel,
          amountPaisa: payment.amountPaisa || this.bdtToPaisa(payment.amount),
          gatewayFeePaisa: gatewayFeePaisa || payment.gatewayFeePaisa,
          refundAmount: newRefundBDT,
          refundAmountPaisa: newRefundPaisa,
          gatewayResponseJson: rawPayload
            ? JSON.stringify(redactPayload(rawPayload))
            : payment.gatewayResponseJson,
        },
      });

      // Upsert GatewayTransaction record for audit trail
      if (valId || gatewayRef || payment.transactionId) {
        await tx.gatewayTransaction.upsert({
          where: { tranId: payment.transactionId },
          update: {
            valId: valId || undefined,
            bankTranId: bankTranId || undefined,
            status: targetStatus,
            riskLevel: riskLevel || undefined,
            cardType: cardType || undefined,
            cardBrand: cardBrand || undefined,
            cardIssuer: cardIssuer || undefined,
            cardIssuerCountry: cardIssuerCountry || undefined,
            storeAmountPaisa: storeAmountPaisa !== undefined ? storeAmountPaisa : undefined,
            rawPayloadJson: rawPayload ? JSON.stringify(redactPayload(rawPayload)) : undefined,
            validatedAt: targetStatus === 'PAID' ? new Date() : undefined,
          },
          create: {
            paymentId: payment.id,
            bookingId: payment.bookingId,
            gatewayName: payment.gatewayName || 'SSLCOMMERZ',
            tranId: payment.transactionId,
            valId: valId || null,
            bankTranId: bankTranId || null,
            amountPaisa: updated.amountPaisa,
            storeAmountPaisa: storeAmountPaisa !== undefined ? storeAmountPaisa : null,
            currency: payment.currency || 'BDT',
            cardType: cardType || null,
            cardBrand: cardBrand || null,
            cardIssuer: cardIssuer || null,
            cardIssuerCountry: cardIssuerCountry || null,
            status: targetStatus,
            riskLevel: riskLevel || null,
            rawPayloadJson: rawPayload ? JSON.stringify(redactPayload(rawPayload)) : null,
            validatedAt: targetStatus === 'PAID' ? new Date() : null,
          },
        }).catch(() => {});
      }

      // Write transition log
      await tx.paymentLog.create({
        data: {
          paymentId,
          fromStatus: currentStatus,
          toStatus: targetStatus,
          reason,
          operator,
          rawPayload: rawPayload ? JSON.stringify(redactPayload(rawPayload)) : null,
        },
      });

      // Synchronize parent Booking status
      if (targetStatus === 'PAID') {
        const isAssistedTrain =
          payment.booking.bookingType === 'TRAIN' &&
          process.env.TRAIN_BOOKING_MODE?.toLowerCase() === 'assisted';

        await tx.booking.update({
          where: { id: payment.bookingId },
          data: {
            status: 'PAID',
            ticketingStatus: isAssistedTrain ? 'PENDING_OFFICIAL_ISSUANCE' : 'ISSUED',
          },
        });

        // Ensure train held seats are confirmed to BOOKED and train assisted requests marked PAID
        if (payment.booking.bookingType === 'TRAIN') {
          await tx.trainSeatOccupancy.updateMany({
            where: {
              bookingId: payment.booking.bookingReference,
              status: 'HELD',
            },
            data: {
              status: 'BOOKED',
              holdExpiresAt: null,
            },
          });

          await tx.trainAssistedRequest.updateMany({
            where: {
              requestId: `TR-REQ-${payment.booking.bookingReference}`,
            },
            data: {
              paymentStatus: 'PAID',
              bookingStatus: 'CONFIRMED',
            },
          });
        }

        // Generate official Receipt if none exists
        const existingReceipt = await tx.receipt.findFirst({
          where: { paymentId },
        });

        if (!existingReceipt) {
          const year = new Date().getFullYear();
          const randHex = Math.floor(100000 + Math.random() * 900000);
          await tx.receipt.create({
            data: {
              receiptNumber: `REC-${year}-${randHex}`,
              bookingId: payment.bookingId,
              paymentId: payment.id,
              amountPaisa: updated.amountPaisa,
              paymentMethod: payment.method,
              gatewayRef: gatewayRef || payment.gatewayRef,
              issuedBy: operator,
              notes: reason,
            },
          });
        }

        // Ledger: Record collections
        await tx.ledgerEntry.create({
          data: {
            bookingId: payment.bookingId,
            paymentId: payment.id,
            accountType: 'CASH_GATEWAY',
            entryType: 'DEBIT',
            amountPaisa: updated.amountPaisa,
            description: `Payment collection via ${payment.method} for booking ${payment.booking.bookingReference}`,
          },
        });
        await tx.ledgerEntry.create({
          data: {
            bookingId: payment.bookingId,
            paymentId: payment.id,
            accountType: 'SALES_REVENUE',
            entryType: 'CREDIT',
            amountPaisa: updated.amountPaisa,
            description: `Ticket revenue recognized for booking ${payment.booking.bookingReference}`,
          },
        });
      } else if (targetStatus === 'REFUNDED' || targetStatus === 'PARTIALLY_REFUNDED') {
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: {
            status: targetStatus === 'REFUNDED' ? 'REFUNDED' : 'CANCELLED',
            ticketingStatus: 'VOIDED',
          },
        });

        await tx.inventoryLock.deleteMany({
          where: { bookingReference: payment.booking.bookingReference },
        });

        await tx.trainSeatOccupancy.deleteMany({
          where: { bookingId: payment.booking.bookingReference },
        });

        // Ledger: Record refund
        await tx.ledgerEntry.create({
          data: {
            bookingId: payment.bookingId,
            paymentId: payment.id,
            accountType: 'REFUNDS_PAYABLE',
            entryType: 'DEBIT',
            amountPaisa: refundAmountPaisa || updated.amountPaisa,
            description: `Refund (${targetStatus}) processed for booking ${payment.booking.bookingReference}: ${reason}`,
          },
        });
        await tx.ledgerEntry.create({
          data: {
            bookingId: payment.bookingId,
            paymentId: payment.id,
            accountType: 'CASH_GATEWAY',
            entryType: 'CREDIT',
            amountPaisa: refundAmountPaisa || updated.amountPaisa,
            description: `Gateway payout to customer for refund: ${reason}`,
          },
        });
      } else if (targetStatus === 'CANCELLED' || targetStatus === 'EXPIRED') {
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { status: 'CANCELLED' },
        });

        // Release any inventory locks or train holds associated with this booking
        await tx.inventoryLock.deleteMany({
          where: { bookingReference: payment.booking.bookingReference },
        });

        await tx.trainSeatOccupancy.deleteMany({
          where: {
            bookingId: payment.booking.bookingReference,
            status: 'HELD',
          },
        });
      }

      return updated;
    });

    return {
      success: true,
      payment: updatedPayment,
    };
  }
}
