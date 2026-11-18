import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import { getCurrentSession } from '@/lib/auth/session';
import { PROMPT_VERSION } from '@/lib/ai-planner/prompts';

export async function GET() {
  try {
    const session = await getCurrentSession();
    // In dev or staff/admin, allow access
    const isAuthorized = session?.user?.role === 'ADMIN' || process.env.NODE_ENV !== 'production';

    const config = getServerConfig();
    const todayStr = new Date().toISOString().split('T')[0];

    const [usages, totalTrips, totalFeedback, lowFeedback, recentConversations] = await Promise.all([
      prisma.plannerUsage.findMany({
        orderBy: { date: 'desc' },
        take: 30,
      }),
      prisma.trip.count(),
      prisma.plannerFeedback.count(),
      prisma.plannerFeedback.findMany({
        where: { rating: 'NOT_HELPFUL' },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.plannerConversation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { messages: { take: 2 } },
      }),
    ]);

    const totalTokensUsed = usages.reduce((sum, u) => sum + u.tokensUsed, 0);
    const totalCostBDT = usages.reduce((sum, u) => sum + u.estimatedCostBDT, 0);

    return NextResponse.json({
      success: true,
      config: {
        enabled: config.AI_PLANNER_ENABLED,
        provider: config.AI_PROVIDER,
        dailyLimitUser: config.AI_DAILY_TOKEN_LIMIT_USER,
        dailyLimitAnon: config.AI_DAILY_TOKEN_LIMIT_ANON,
        monthlyBudgetBDT: config.AI_MONTHLY_BUDGET_BDT,
        promptVersion: PROMPT_VERSION,
      },
      stats: {
        totalTokensUsed,
        totalCostBDT: Number(totalCostBDT.toFixed(2)),
        totalTripsCreated: totalTrips,
        totalFeedback,
        lowFeedbackCount: lowFeedback.length,
      },
      lowFeedback,
      recentConversations,
      usages,
    });
  } catch (err: any) {
    console.error('[API: GET /api/admin/ai-planner] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to fetch AI admin metrics' }, { status: 500 });
  }
}
