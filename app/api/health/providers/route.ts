import { NextResponse } from 'next/server';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET() {
  try {
    const config = getServerConfig();

    const providers = {
      timestamp: new Date().toISOString(),
      environment: config.APP_ENV,
      flight: {
        activeProvider: config.FLIGHT_PROVIDER,
        mode: config.FLIGHT_PROVIDER === 'mock' ? 'MOCK' : config.APP_ENV.toUpperCase(),
        baseUrl: config.FLIGHT_BASE_URL,
        status: 'OPERATIONAL',
      },
      hotel: {
        activeProvider: config.HOTEL_PROVIDER,
        mode: config.HOTEL_PROVIDER === 'mock' ? 'MOCK' : config.APP_ENV.toUpperCase(),
        baseUrl: config.HOTEL_BASE_URL,
        status: 'OPERATIONAL',
      },
      bus: {
        activeProvider: config.BUS_PROVIDER,
        mode: 'MOCK_WITH_INVENTORY_LOCKS',
        status: 'OPERATIONAL',
      },
      launch: {
        activeProvider: config.LAUNCH_PROVIDER,
        mode: 'MOCK_WITH_INVENTORY_LOCKS',
        status: 'OPERATIONAL',
      },
      payment: {
        activeGateways: config.PAYMENT_GATEWAYS.split(','),
        mode: config.PAYMENT_GATEWAYS === 'mock' ? 'MOCK' : config.APP_ENV.toUpperCase(),
        sslcommerz: {
          configured: !!config.SSLCOMMERZ_STORE_ID,
          isLive: config.SSLCOMMERZ_IS_LIVE,
        },
        bkash: {
          configured: !!config.BKASH_APP_KEY,
          baseUrl: config.BKASH_BASE_URL,
        },
        nagad: {
          configured: !!config.NAGAD_MERCHANT_ID,
          baseUrl: config.NAGAD_BASE_URL,
        },
        status: 'OPERATIONAL',
      },
      notification: {
        email: {
          active: config.NOTIFICATION_PROVIDER,
          host: config.SMTP_HOST,
          configured: !!config.SMTP_USER,
        },
        sms: {
          active: config.SMS_PROVIDER,
          senderId: config.SMS_SENDER_ID,
        },
        status: 'OPERATIONAL',
      },
    };

    return NextResponse.json(providers);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed to retrieve providers status' }, { status: 500 });
  }
}
