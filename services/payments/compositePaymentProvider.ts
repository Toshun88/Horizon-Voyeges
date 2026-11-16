import {
  PaymentInitiateRequest,
  PaymentInitiateResponse,
  PaymentProvider,
} from '../interfaces';
import { SslCommerzPaymentAdapter } from './sslcommerzAdapter';
import { OfficePaymentAdapter } from './officePaymentAdapter';
import { MockPaymentProvider } from '../mockAdapters';
import { getServerConfig } from '@/lib/serverConfig';
import prisma from '@/lib/prisma';
import { PaymentStateMachine } from '@/lib/paymentStateMachine';

export class CompositePaymentProvider implements PaymentProvider {
  private sslcommerz = new SslCommerzPaymentAdapter();
  private office = new OfficePaymentAdapter();
  private mock = new MockPaymentProvider();

  public isMock(): boolean {
    try {
      const config = getServerConfig();
      if (config.PAYMENT_PROVIDER === 'mock') return true;
      if (config.PAYMENT_PROVIDER === 'sslcommerz') return false;
      return config.PAYMENT_GATEWAYS === 'mock';
    } catch {
      return false;
    }
  }

  async initiatePayment(req: PaymentInitiateRequest & {
    channelCode?: string;
    userId?: string;
    productType?: string;
    attemptNumber?: number;
    paymentId?: string;
    emiSelected?: boolean;
    emiTenureMonths?: number;
  }): Promise<PaymentInitiateResponse> {
    if (this.isMock()) {
      return this.mock.initiatePayment(req);
    }

    // Office cash / manual counter handling
    if (req.method === 'OFFICE') {
      return this.office.initiatePayment(req);
    }

    // All other digital methods (bKash, Nagad, Rocket, Upay, Cards, NetBanking, EMI)
    // route through the unified SSLCommerz gateway integration
    return this.sslcommerz.initiatePayment({
      ...req,
      channelCode: req.channelCode || req.method?.toLowerCase(),
    });
  }

  async verifyPayment(transactionId: string): Promise<{
    success: boolean;
    status: string;
    gatewayRef?: string;
    data?: any;
  }> {
    if (this.isMock()) {
      return this.mock.verifyPayment(transactionId);
    }

    // Check payment record in DB
    const payment = await prisma.payment.findUnique({
      where: { transactionId },
    });

    if (payment?.gatewayName === 'OFFICE' || transactionId.startsWith('OFFICE-')) {
      return this.office.verifyPayment(transactionId);
    }

    const valId = payment?.valId || payment?.gatewayRef || transactionId;
    return this.sslcommerz.verifyPayment(valId);
  }

  async queryStatus(transactionId: string): Promise<{
    found: boolean;
    status: string;
    data?: any;
  }> {
    if (this.isMock()) {
      return { found: true, status: 'PAID' };
    }
    return this.sslcommerz.queryTransaction(transactionId);
  }

  async refundPayment(
    transactionId: string,
    amountBDT: number,
    remarks = 'Customer requested refund via Horizon Voyages'
  ): Promise<{ success: boolean; refundId: string; errorReason?: string }> {
    if (this.isMock()) {
      return this.mock.refundPayment(transactionId, amountBDT);
    }

    const payment = await prisma.payment.findUnique({
      where: { transactionId },
    });

    if (payment?.gatewayName === 'OFFICE' || transactionId.startsWith('OFFICE-')) {
      return { success: true, refundId: `OFFICE-REF-${Date.now()}` };
    }

    const bankTranId = payment?.bankTranId || payment?.gatewayRef || transactionId;
    return this.sslcommerz.refundPayment(bankTranId, amountBDT, remarks);
  }
}
