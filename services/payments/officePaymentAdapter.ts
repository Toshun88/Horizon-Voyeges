import {
  PaymentInitiateRequest,
  PaymentInitiateResponse,
  PaymentProvider,
} from '../interfaces';
import prisma from '@/lib/prisma';

export interface OfficePaymentInstructions {
  reference: string;
  deadlineHours: number;
  counterAddress: string;
  counterHours: string;
  hotline: string;
  whatsapp: string;
  bankAccounts: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    branch: string;
    routingNumber: string;
  }[];
}

export const OFFICE_PAYMENT_CONFIG: OfficePaymentInstructions = {
  reference: '',
  deadlineHours: 24,
  counterAddress: 'Horizon Voyages, Level 4, Plot 12, Gulshan Avenue, Gulshan-1, Dhaka-1212',
  counterHours: 'Saturday to Thursday: 09:00 AM – 08:00 PM, Friday: 02:00 PM – 08:00 PM',
  hotline: '+880 1675-360022',
  whatsapp: '+8801675360022',
  bankAccounts: [
    {
      bankName: 'BRAC Bank PLC',
      accountName: 'Horizon Voyages Limited',
      accountNumber: '1501204859600001',
      branch: 'Gulshan 1 Branch',
      routingNumber: '060261735',
    },
    {
      bankName: 'The City Bank PLC',
      accountName: 'Horizon Voyages Limited',
      accountNumber: '1102938475001',
      branch: 'Gulshan Branch',
      routingNumber: '225261890',
    },
    {
      bankName: 'Dutch-Bangla Bank PLC',
      accountName: 'Horizon Voyages Limited',
      accountNumber: '1161100034981',
      branch: 'Gulshan Branch',
      routingNumber: '090261453',
    },
  ],
};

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
