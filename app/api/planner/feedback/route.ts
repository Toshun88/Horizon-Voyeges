import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { z } from 'zod';

const FeedbackSchema = z.object({
  messageId: z.string().optional(),
  conversationId: z.string().optional(),
  rating: z.enum(['HELPFUL', 'NOT_HELPFUL']),
  reason: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const userId = session?.userId || null;

    const body = await req.json();
    const parseResult = FeedbackSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json({ success: false, error: 'Invalid feedback parameters' }, { status: 400 });
    }

    const { messageId, conversationId, rating, reason } = parseResult.data;

    await prisma.plannerFeedback.create({
      data: {
        messageId: messageId || null,
        conversationId: conversationId || null,
        rating,
        reason: reason || null,
        userId,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Thank you for your feedback! It helps us improve itinerary accuracy.',
    });
  } catch (err: any) {
    console.error('[API: /api/planner/feedback] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to record feedback' }, { status: 500 });
  }
}
