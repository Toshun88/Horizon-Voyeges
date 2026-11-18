import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generatePrintableItineraryHtml } from '@/lib/ai-planner/pdfExporter';
import { TripPlan } from '@/lib/ai-planner/schemas';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const language = (body.language === 'bn' ? 'bn' : 'en') as 'en' | 'bn';

    let plan: TripPlan | null = body.plan || null;

    if (!plan && id && id !== 'preview') {
      const trip = await prisma.trip.findUnique({
        where: { id },
        include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
      });

      if (trip && trip.versions[0]) {
        plan = JSON.parse(trip.versions[0].planJson);
      }
    }

    if (!plan) {
      return NextResponse.json({ success: false, error: 'No trip plan provided for export' }, { status: 400 });
    }

    const html = generatePrintableItineraryHtml(plan, language);

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `inline; filename="horizon-itinerary-${plan.id}.html"`,
      },
    });
  } catch (err: any) {
    console.error('[API: /api/trips/[id]/export] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to generate printable itinerary' }, { status: 500 });
  }
}
