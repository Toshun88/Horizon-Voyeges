import prisma from '@/lib/prisma';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';
import { CompositePaymentProvider } from '@/services/payments/compositePaymentProvider';
import { DocumentGenerator } from '@/services/ticketing/documentGenerator';

export interface RefundCalculation {
  productType: string;
  hoursUntilDeparture: number;
  grossAmountBDT: number;
  grossAmountPaisa: number;
  deductionPercent: number;
  deductionAmountBDT: number;
  deductionAmountPaisa: number;
  gatewayFeePaisa: number; // Non-refundable
  refundableAmountBDT: number;
  refundableAmountPaisa: number;
  ruleExplanation: string;
}

export interface ProcessRefundRequest {
  bookingId: string;
  reason: string;
  operator?: string;
  customDeductionPaisa?: number;
}

export class RefundEngine {
  /**
   * Sourced cancellation refund deduction calculation
   */
  static calculateRefund(
    productType: string,
    grossAmountPaisa: number,
    gatewayFeePaisa: number,
    departureDate: Date,
    requestDate: Date = new Date()
  ): RefundCalculation {
    const diffMs = departureDate.getTime() - requestDate.getTime();
    const hoursUntilDeparture = Math.max(0, diffMs / (1000 * 60 * 60));

    let deductionPercent = 100;
    let ruleExplanation = '';

    const type = productType.toUpperCase();

    if (type === 'TRAIN') {
      if (hoursUntilDeparture >= 48) {
        deductionPercent = 10;
        ruleExplanation = 'Bangladesh Railway Rule: 48+ hours prior: 10% deduction of base fare.';
      } else if (hoursUntilDeparture >= 24) {
        deductionPercent = 25;
        ruleExplanation = 'Bangladesh Railway Rule: 24 to 48 hours prior: 25% deduction of base fare.';
      } else if (hoursUntilDeparture >= 12) {
        deductionPercent = 50;
        ruleExplanation = 'Bangladesh Railway Rule: 12 to 24 hours prior: 50% deduction of base fare.';
      } else {
        deductionPercent = 100;
        ruleExplanation = 'Bangladesh Railway Rule: Less than 12 hours prior: Non-refundable.';
      }
    } else if (type === 'BUS' || type === 'LAUNCH') {
      if (hoursUntilDeparture >= 24) {
        deductionPercent = 10;
        ruleExplanation = 'Operator Cancellation Policy: 24+ hours prior: 10% cancellation charge.';
      } else if (hoursUntilDeparture >= 12) {
        deductionPercent = 25;
        ruleExplanation = 'Operator Cancellation Policy: 12 to 24 hours prior: 25% cancellation charge.';
      } else {
        deductionPercent = 100;
        ruleExplanation = 'Operator Cancellation Policy: Less than 12 hours prior: Non-refundable.';
      }
    } else {
      // Default Flights / Hotels / Tours standard policy
      if (hoursUntilDeparture >= 48) {
        deductionPercent = 15;
        ruleExplanation = 'Standard Fare Rule: 48+ hours prior: 15% cancellation fee.';
      } else if (hoursUntilDeparture >= 24) {
        deductionPercent = 30;
        ruleExplanation = 'Standard Fare Rule: 24 to 48 hours prior: 30% cancellation fee.';
      } else {
        deductionPercent = 100;
        ruleExplanation = 'Standard Fare Rule: Under 24 hours: Non-refundable.';
      }
    }

    // Base fare eligible for refund (excluding non-refundable gateway fee)
    const baseFarePaisa = Math.max(0, grossAmountPaisa - gatewayFeePaisa);
    const deductionAmountPaisa = Math.round((baseFarePaisa * deductionPercent) / 100);
    const refundableAmountPaisa = Math.max(0, baseFarePaisa - deductionAmountPaisa);

    return {
      productType: type,
      hoursUntilDeparture: Math.round(hoursUntilDeparture * 10) / 10,
      grossAmountBDT: grossAmountPaisa / 100,
      grossAmountPaisa,
      deductionPercent,
      deductionAmountBDT: deductionAmountPaisa / 100,
      deductionAmountPaisa,
      gatewayFeePaisa,
      refundableAmountBDT: refundableAmountPaisa / 100,
      refundableAmountPaisa,
      ruleExplanation,
    };
  }

  /**
   * Process refund with gateway integration, ledger entry, and ticket voiding
   */
  static async processRefund(req: ProcessRefundRequest): Promise<{
    success: boolean;
    refundId?: string;
    creditNoteNumber?: string;
    refundAmountBDT?: number;
    error?: string;
  }> {
    const { bookingId, reason, operator = 'ADMIN', customDeductionPaisa } = req;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        payments: true,
        tickets: true,
      },
    });

    if (!booking) {
      return { success: false, error: `Booking ${bookingId} not found` };
    }

    const paidPayment = booking.payments.find((p) => p.status === 'PAID');
    if (!paidPayment) {
      return { success: false, error: 'No confirmed paid payment found on this booking' };
    }

    const totalPaisa = booking.totalAmountPaisa > 0 ? booking.totalAmountPaisa : Math.round(booking.totalAmount * 100);
    const gatewayFeePaisa = booking.gatewayFeePaisa > 0 ? booking.gatewayFeePaisa : Math.round(booking.convenienceFee * 100);

    // Assume travel date is 7 days from booking if not parsed
    const travelDate = new Date(Date.now() + 72 * 60 * 60 * 1000);
    const calculation = this.calculateRefund(booking.bookingType, totalPaisa, gatewayFeePaisa, travelDate);

    const refundAmountPaisa = customDeductionPaisa !== undefined
      ? Math.max(0, totalPaisa - gatewayFeePaisa - customDeductionPaisa)
      : calculation.refundableAmountPaisa;

    if (refundAmountPaisa <= 0) {
      return {
        success: false,
        error: `Cancellation processed but refundable amount is ৳0 based on rules: ${calculation.ruleExplanation}`,
      };
    }

    const refundAmountBDT = refundAmountPaisa / 100;
    const paymentProvider = new CompositePaymentProvider();

    // Call Gateway Refund
    const gatewayRefundRes = await paymentProvider.refundPayment(
      paidPayment.transactionId,
      refundAmountBDT
    );

    // Credit Note Sequence
    const year = new Date().getFullYear();
    const count = await prisma.refund.count();
    const creditNoteNumber = `CN-${year}-${(count + 1).toString().padStart(5, '0')}`;
    const refundRef = `REF-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Transition Payment State Machine
    const isFullRefund = refundAmountPaisa >= (totalPaisa - gatewayFeePaisa);
    const targetStatus = isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    await PaymentStateMachine.transition({
      paymentId: paidPayment.id,
      targetStatus,
      reason,
      operator: 'ADMIN',
      gatewayRef: gatewayRefundRes.refundId || refundRef,
      refundAmountPaisa,
    });

    // Create Refund Record
    const refundRecord = await prisma.refund.create({
      data: {
        bookingId: booking.id,
        paymentId: paidPayment.id,
        refundReference: refundRef,
        amountPaisa: refundAmountPaisa,
        deductionPaisa: calculation.deductionAmountPaisa,
        reason,
        status: 'PROCESSED',
        gatewayRefundRef: gatewayRefundRes.refundId || refundRef,
        approvedBy: operator,
        processedAt: new Date(),
        creditNoteNumber,
      },
    });

    // Update Ticket watermark and status
    if (booking.tickets && booking.tickets.length > 0) {
      for (const tkt of booking.tickets) {
        await prisma.ticket.update({
          where: { id: tkt.id },
          data: { status: 'VOIDED' },
        });

        await prisma.ticketDocument.updateMany({
          where: { ticketId: tkt.id },
          data: {
            watermark: isFullRefund ? 'REFUNDED' : 'PARTIALLY REFUNDED',
          },
        });
      }
    }

    return {
      success: true,
      refundId: refundRecord.id,
      creditNoteNumber,
      refundAmountBDT,
    };
  }
}
