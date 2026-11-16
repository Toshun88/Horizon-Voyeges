import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';

export async function GET() {
  const startTime = Date.now();
  let dbStatus = 'UP';
  let dbLatencyMs = 0;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
  } catch (e: any) {
    dbStatus = 'DOWN';
  }

  const config = getServerConfig();

  const responsePayload = {
    status: dbStatus === 'UP' ? 'HEALTHY' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: config.APP_ENV,
    checks: {
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      memory: {
        heapUsedMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        rssMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
    },
    latencyMs: Date.now() - startTime,
  };

  return NextResponse.json(responsePayload, {
    status: dbStatus === 'UP' ? 200 : 503,
  });
}
