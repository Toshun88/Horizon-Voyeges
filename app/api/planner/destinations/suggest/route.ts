import { NextRequest, NextResponse } from 'next/server';
import { suggestDestinations } from '@/lib/ai-planner/destinationSuggester';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const budgetMaxBDT = searchParams.get('budget') ? parseInt(searchParams.get('budget')!, 10) : undefined;
    const durationDays = searchParams.get('duration') ? parseInt(searchParams.get('duration')!, 10) : undefined;
    const month = searchParams.get('month') || undefined;
    const isDomesticOnly = searchParams.get('domestic') === 'true';
    const interests = searchParams.get('interests') ? searchParams.get('interests')!.split(',') : [];

    const suggestions = await suggestDestinations({
      budgetMaxBDT,
      durationDays,
      month,
      interests,
      isDomesticOnly,
    });

    return NextResponse.json({
      success: true,
      suggestions,
    });
  } catch (err: any) {
    console.error('[API: /api/planner/destinations/suggest] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve destination suggestions.' },
      { status: 500 }
    );
  }
}
