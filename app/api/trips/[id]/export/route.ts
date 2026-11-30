import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { generatePrintableItineraryHtml } from '@/lib/ai-planner/pdfExporter';
import { TripPlan } from '@/lib/ai-planner/schemas';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const langParam = req.nextUrl.searchParams.get('lang');
    const language = (langParam === 'bn' ? 'bn' : 'en') as 'en' | 'bn';

    if (!id || id === 'preview') {
      return NextResponse.json(
        { success: false, error: 'Please export from the planner page or save your trip first.' },
        { status: 400 }
      );
    }

    const session = await getCurrentSession();
    const trip = await prisma.trip.findUnique({
      where: { id },
      include: {
        versions: { orderBy: { versionNumber: 'desc' }, take: 1 },
        collaborators: true,
      },
    });

    if (!trip || !trip.versions[0]) {
      return NextResponse.json({ success: false, error: 'Saved trip not found.' }, { status: 404 });
    }

    const isOwner = Boolean(session?.userId && trip.userId === session.userId);
    const isCollaborator = Boolean(
      session?.user?.email && trip.collaborators.some((c) => c.email === session.user?.email)
    );
    if (!isOwner && !isCollaborator) {
      return NextResponse.json({ success: false, error: 'Unauthorized to export this trip.' }, { status: 403 });
    }

    const plan = JSON.parse(trip.versions[0].planJson) as TripPlan;
    const html = generatePrintableItineraryHtml(plan, language);

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `inline; filename="horizon-itinerary-${plan.id}.html"`,
      },
    });
  } catch (err: any) {
    console.error('[API: GET /api/trips/[id]/export] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to generate printable itinerary' }, { status: 500 });
  }
}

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
