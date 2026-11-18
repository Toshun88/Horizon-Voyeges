import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { z } from 'zod';

const VoteSchema = z.object({
  optionId: z.string().optional(),
  vote: z.enum(['UP', 'DOWN', 'FAVORITE']),
  voterName: z.string().trim().min(1).max(60).default('Traveler Friend'),
  comment: z.string().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();
    const body = await req.json();
    const parseResult = VoteSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json({ success: false, error: 'Invalid vote parameters' }, { status: 400 });
    }

    const { optionId, vote, voterName, comment } = parseResult.data;
    const voterIdentifier = session?.user?.name || voterName;

    const voteRecord = await prisma.tripVote.create({
      data: {
        tripId: id,
        optionId: optionId || null,
        voterIdentifier,
        vote,
        comment: comment || null,
      },
    });

    // Compute updated consensus
    const allVotes = await prisma.tripVote.findMany({ where: { tripId: id } });
    const upVotes = allVotes.filter((v) => v.vote === 'UP').length;
    const downVotes = allVotes.filter((v) => v.vote === 'DOWN').length;
    const favoriteVotes = allVotes.filter((v) => v.vote === 'FAVORITE').length;

    return NextResponse.json({
      success: true,
      vote: voteRecord,
      consensus: {
        totalVotes: allVotes.length,
        upVotes,
        downVotes,
        favoriteVotes,
      },
      message: 'Vote recorded!',
    });
  } catch (err: any) {
    console.error('[API: /api/trips/[id]/vote] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to record vote' }, { status: 500 });
  }
}
