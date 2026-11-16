import { NextResponse } from 'next/server';
import { BackgroundJobs } from '@/lib/jobs';
import { getServerConfig } from '@/lib/serverConfig';

export async function POST(request: Request) {
  try {
    const config = getServerConfig();
    const authHeader = request.headers.get('authorization');
    const secret = authHeader?.replace('Bearer ', '') || new URL(request.url).searchParams.get('secret');

    if (secret !== config.WEBHOOK_SECRET && secret !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized cron invocation' }, { status: 401 });
    }

    const expireResult = await BackgroundJobs.expireUnpaidBookings();
    const retryResult = await BackgroundJobs.retryPendingTicketing();
    const exchangeResult = await BackgroundJobs.refreshExchangeRates();
    const pruneResult = await BackgroundJobs.pruneStaleAuditLogs();

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results: {
        expiredUnpaidBookings: expireResult.expiredCount,
        issuedPendingTickets: retryResult.issuedCount,
        exchangeRatesRefreshed: exchangeResult.refreshed,
        ratesCount: exchangeResult.ratesCount,
        prunedAuditLogs: pruneResult.prunedCount,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
