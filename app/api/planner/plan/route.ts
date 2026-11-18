import { NextRequest, NextResponse } from 'next/server';
import { PlannerFormInputSchema } from '@/lib/ai-planner/schemas';
import { getActiveAIProvider } from '@/lib/ai-planner/providers';
import { checkAIGuardrails, recordAIUsage } from '@/lib/ai-planner/guardrails';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const userId = session?.userId || null;
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1';

    // 1. Check Guardrails & Token Limits
    const guardrail = await checkAIGuardrails({
      userId,
      ipAddress: ip,
      estimatedTokens: 2500,
    });

    if (!guardrail.allowed) {
      return NextResponse.json(
        { success: false, error: guardrail.reason || 'AI planning temporarily unavailable.' },
        { status: 429 }
      );
    }

    // 2. Validate Input Payload with Zod
    const body = await req.json();
    const parseResult = PlannerFormInputSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid planning parameters.',
          details: parseResult.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
        },
        { status: 400 }
      );
    }

    const input = parseResult.data;
    const provider = getActiveAIProvider();

    // 3. Generate Grounded Trip Plan
    const plan = await provider.generatePlan(input, {
      userId,
      language: input.language,
    });

    // 4. Record Token Usage
    await recordAIUsage({
      userId,
      ipAddress: ip,
      tokensUsed: 2200,
      model: provider.name,
    });

    return NextResponse.json({
      success: true,
      plan,
      isDegraded: guardrail.isDegraded,
      provider: provider.name,
    });
  } catch (err: any) {
    console.error('[API: /api/planner/plan] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to generate travel plan.' },
      { status: 500 }
    );
  }
}
