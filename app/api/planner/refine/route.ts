import { NextRequest, NextResponse } from 'next/server';
import { TripPlanSchema } from '@/lib/ai-planner/schemas';
import { getActiveAIProvider } from '@/lib/ai-planner/providers';
import { checkAIGuardrails, recordAIUsage } from '@/lib/ai-planner/guardrails';
import { getCurrentSession } from '@/lib/auth/session';
import { z } from 'zod';

const RefineRequestSchema = z.object({
  currentPlan: TripPlanSchema,
  instruction: z.string().trim().min(2).max(500),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const userId = session?.userId || null;
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1';

    const guardrail = await checkAIGuardrails({
      userId,
      ipAddress: ip,
      estimatedTokens: 1800,
    });

    if (!guardrail.allowed) {
      return NextResponse.json(
        { success: false, error: guardrail.reason || 'AI refinement quota exceeded.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parseResult = RefineRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid refinement parameters.' },
        { status: 400 }
      );
    }

    const { currentPlan, instruction } = parseResult.data;
    const provider = getActiveAIProvider();

    const result = await provider.refinePlan(currentPlan, instruction, { userId });

    await recordAIUsage({
      userId,
      ipAddress: ip,
      tokensUsed: 1400,
      model: provider.name,
    });

    return NextResponse.json({
      success: true,
      plan: result.plan,
      diff: result.diff,
      assistantReply: result.assistantReply,
    });
  } catch (err: any) {
    console.error('[API: /api/planner/refine] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to refine trip plan.' },
      { status: 500 }
    );
  }
}
