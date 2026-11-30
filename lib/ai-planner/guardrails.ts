import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import crypto from 'crypto';

export interface GuardrailCheckResult {
  allowed: boolean;
  reason?: string;
  isDegraded?: boolean;
}

/**
 * Deterministic hash of an IP address to preserve privacy while rate-limiting
 */
export function hashIp(ip: string): string {
  const salt = 'horizon_ai_ip_salt_2026';
  return crypto.createHmac('sha256', salt).update(ip || '127.0.0.1').digest('hex').slice(0, 24);
}

/**
 * Checks all guardrails: admin kill switch, daily token budget, monthly spend cap
 */
export async function checkAIGuardrails(params: {
  userId?: string | null;
  ipAddress: string;
  estimatedTokens?: number;
}): Promise<GuardrailCheckResult> {
  const config = getServerConfig();

  // 1. Admin Kill Switch Check
  if (!config.AI_PLANNER_ENABLED) {
    return {
      allowed: false,
      reason: 'The AI Travel Planner is temporarily undergoing scheduled maintenance. Please use our direct search engines.',
    };
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const ipHash = hashIp(params.ipAddress);
  const estimatedTokens = params.estimatedTokens || 1500;

  try {
    // 2. Daily Rate / Token Limit Check
    // Local deterministic engine has zero external API cost, so allow generous exploration
    const isLocalEngine =
      config.AI_PROVIDER === 'mock' ||
      (config.AI_PROVIDER === 'gemini' && !config.GEMINI_API_KEY && !process.env.GEMINI_API_KEY);

    const maxDailyTokens = isLocalEngine
      ? 500000
      : params.userId
      ? config.AI_DAILY_TOKEN_LIMIT_USER
      : config.AI_DAILY_TOKEN_LIMIT_ANON;

    const usageRecord = await prisma.plannerUsage.findFirst({
      where: {
        date: todayStr,
        OR: [
          params.userId ? { userId: params.userId } : { ipHash },
        ],
      },
    });

    if (usageRecord && usageRecord.tokensUsed + estimatedTokens > maxDailyTokens) {
      return {
        allowed: false,
        reason: params.userId
          ? 'You have reached your daily AI planning limit. Your quota will refresh at midnight.'
          : 'Anonymous AI planning quota reached for today. Please sign in or create an account for a higher daily allowance!',
      };
    }

    // 3. Global Monthly Spending Cap Check
    const currentMonth = todayStr.slice(0, 7); // YYYY-MM
    const monthlyUsages = await prisma.plannerUsage.findMany({
      where: {
        date: { startsWith: currentMonth },
      },
      select: { estimatedCostBDT: true },
    });

    const totalMonthSpendBDT = monthlyUsages.reduce((sum, u) => sum + (u.estimatedCostBDT || 0), 0);
    if (totalMonthSpendBDT > config.AI_MONTHLY_BUDGET_BDT) {
      // Degrade to mock provider rather than crashing
      return {
        allowed: true,
        isDegraded: true,
        reason: 'Monthly AI cloud budget cap reached. Operating in high-speed local engine mode.',
      };
    }

    return { allowed: true };
  } catch (err) {
    console.error('[AI Guardrails] Database error while checking limits:', err);
    // Allow fallback so user experience is not abruptly terminated
    return { allowed: true };
  }
}

/**
 * Records token consumption and estimated cost
 */
export async function recordAIUsage(params: {
  userId?: string | null;
  ipAddress: string;
  tokensUsed: number;
  model?: string;
}) {
  const todayStr = new Date().toISOString().split('T')[0];
  const ipHash = hashIp(params.ipAddress);
  // Approx cost: BDT 0.05 per 1,000 tokens for flash models
  const costBDT = (params.tokensUsed / 1000) * 0.05;

  try {
    const existing = await prisma.plannerUsage.findFirst({
      where: {
        ipHash,
        date: todayStr,
        userId: params.userId || null,
      },
    });

    if (existing) {
      await prisma.plannerUsage.update({
        where: { id: existing.id },
        data: {
          tokensUsed: existing.tokensUsed + params.tokensUsed,
          estimatedCostBDT: existing.estimatedCostBDT + costBDT,
          requestCount: existing.requestCount + 1,
        },
      });
    } else {
      await prisma.plannerUsage.create({
        data: {
          userId: params.userId || null,
          ipHash,
          date: todayStr,
          tokensUsed: params.tokensUsed,
          estimatedCostBDT: costBDT,
          requestCount: 1,
        },
      });
    }
  } catch (err) {
    console.error('[AI Usage] Failed to record usage:', err);
  }
}
