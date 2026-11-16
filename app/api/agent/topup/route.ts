import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { paymentProvider } from '@/services';
import { getServerConfig } from '@/lib/serverConfig';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user || (session.user.role !== 'AGENT' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ success: false, error: 'Agent authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { amountBDT, channelCode = 'sslcommerz' } = body;

    const amount = Number(amountBDT);
    if (!amount || amount < 500) {
      return NextResponse.json(
        { success: false, error: 'Minimum top-up amount is BDT 500' },
        { status: 400 }
      );
    }

    const agentProfile = await prisma.agentProfile.findUnique({
      where: { userId: session.userId },
      include: { user: true },
    });

    if (!agentProfile) {
      return NextResponse.json({ success: false, error: 'Agent profile not found' }, { status: 404 });
    }

    const config = getServerConfig();
    const topupRef = `TOPUP-${agentProfile.id.slice(0, 8)}-${Date.now().toString().slice(-4)}`;

    const payRes = await paymentProvider.initiatePayment({
      bookingReference: topupRef,
      amount,
      currency: 'BDT',
      method: channelCode.toUpperCase(),
      channelCode,
      productType: 'AGENT_TOPUP',
      customerPhone: agentProfile.businessPhone,
      customerEmail: agentProfile.user.email || 'agent@horizonvoyages.com',
      userId: session.userId,
    });

    if (config.PAYMENT_PROVIDER === 'mock') {
      // In mock mode, immediately apply credit
      const topupPaisa = Math.round(amount * 100);
      const newUsed = Math.max(0, agentProfile.usedCreditPaisa - topupPaisa);
      await prisma.agentProfile.update({
        where: { id: agentProfile.id },
        data: {
          usedCreditPaisa: newUsed,
        },
      });

      return NextResponse.json({
        success: true,
        message: `Successfully topped up BDT ${amount} (Mock Provider)`,
        transactionId: payRes.transactionId,
        availableCreditPaisa: agentProfile.creditLimitPaisa - newUsed,
      });
    }

    return NextResponse.json({
      success: true,
      transactionId: payRes.transactionId,
      redirectUrl: payRes.redirectUrl,
    });
  } catch (err: any) {
    console.error('Agent topup error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
