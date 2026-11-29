import {
  PaymentInitiateRequest,
  PaymentInitiateResponse,
  PaymentProvider,
} from '../interfaces';
import prisma from '@/lib/prisma';
export { OFFICE_PAYMENT_CONFIG, type OfficePaymentInstructions } from '@/lib/payments/officeConfig';

export class OfficePaymentAdapter implements PaymentProvider {
  async initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse> {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const transactionId = `OFFICE-${dateStr}-${randomSuffix}`;

    return {
      success: true,
      transactionId,
      status: 'PENDING',
      message: `Offline office payment reserved. Present ref ${transactionId} at our Gulshan office or deposit to our bank account within 24 hours.`,
      redirectUrl: `/manage-booking?bookingRef=${req.bookingReference}&paymentMethod=OFFICE&tranId=${transactionId}`,
    };
  }

  async verifyPayment(transactionId: string): Promise<{ success: boolean; status: string }> {
    try {
      const payment = await prisma.payment.findUnique({
        where: { transactionId },
      });

      if (!payment) {
        return { success: false, status: 'NOT_FOUND' };
      }

      return {
        success: payment.status === 'PAID',
        status: payment.status,
      };
    } catch {
      return { success: false, status: 'ERROR' };
    }
  }

  async refundPayment(transactionId: string, amount: number): Promise<{ success: boolean; refundId: string }> {
    const refundId = `REF-OFFICE-${Date.now()}`;
    return {
      success: true,
      refundId,
    };
  }
}
