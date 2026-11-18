import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import crypto from 'crypto';
import { z } from 'zod';

const InviteCollaboratorSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(['VIEWER', 'EDITOR']).default('VIEWER'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentSession();

    if (!session || !session.userId) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const trip = await prisma.trip.findUnique({ where: { id } });
    if (!trip || trip.userId !== session.userId) {
      return NextResponse.json({ success: false, error: 'Trip not found or unauthorized' }, { status: 404 });
    }

    const body = await req.json();
    const parseResult = InviteCollaboratorSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json({ success: false, error: 'Valid email required' }, { status: 400 });
    }

    const { email, name, role } = parseResult.data;
    const inviteToken = crypto.randomBytes(16).toString('hex');

    const collaborator = await prisma.tripCollaborator.create({
      data: {
        tripId: id,
        email,
        name: name || email.split('@')[0],
        role,
        inviteToken,
      },
    });

    return NextResponse.json({
      success: true,
      collaborator,
      inviteLink: `/trips/${id}?invite=${inviteToken}`,
      message: `Invitation generated for ${email}.`,
    });
  } catch (err: any) {
    console.error('[API: /api/trips/[id]/collaborate] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to invite collaborator' }, { status: 500 });
  }
}
