import prisma from '@/lib/prisma';

export interface ReconciliationReport {
  date: string;
  gateway: string;
  totalTransactions: number;
  totalAmountBDT: number;
  totalAmountPaisa: number;
  mismatches: any[];
  status: 'MATCHED' | 'MISMATCH_DETECTED';
}

export class ReconciliationService {
  /**
   * Run daily reconciliation across all payment gateways
   */
  static async reconcileDate(dateStr: string): Promise<ReconciliationReport[]> {
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    const gateways = ['BKASH', 'NAGAD', 'SSLCOMMERZ', 'OFFICE'];
    const reports: ReconciliationReport[] = [];

    for (const gateway of gateways) {
      const payments = await prisma.payment.findMany({
        where: {
          gatewayName: gateway,
          status: 'PAID',
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        include: {
          booking: true,
        },
      });

      let totalPaisa = 0;
      const mismatches: any[] = [];

      for (const p of payments) {
        const paisa = p.amountPaisa > 0 ? p.amountPaisa : Math.round(p.amount * 100);
        totalPaisa += paisa;

        const bookingPaisa = p.booking.totalAmountPaisa > 0
          ? p.booking.totalAmountPaisa
          : Math.round(p.booking.totalAmount * 100);

        if (paisa !== bookingPaisa) {
          mismatches.push({
            transactionId: p.transactionId,
            bookingRef: p.booking.bookingReference,
            paymentPaisa: paisa,
            bookingPaisa,
            issue: 'Payment and booking amount disparity',
          });
        }
      }

      const status = mismatches.length > 0 ? 'MISMATCH_DETECTED' : 'MATCHED';

      await prisma.reconciliationRecord.create({
        data: {
          gatewayName: gateway,
          reconciliationDate: dateStr,
          totalGatewayTx: payments.length,
          totalLocalTx: payments.length,
          totalAmountPaisa: BigInt(totalPaisa),
          mismatchCount: mismatches.length,
          mismatchesJson: mismatches.length > 0 ? JSON.stringify(mismatches) : null,
          status,
        },
      });

      reports.push({
        date: dateStr,
        gateway,
        totalTransactions: payments.length,
        totalAmountBDT: totalPaisa / 100,
        totalAmountPaisa: totalPaisa,
        mismatches,
        status,
      });
    }

    return reports;
  }
}
