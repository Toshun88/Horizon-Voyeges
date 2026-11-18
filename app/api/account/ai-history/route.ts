import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const conversations = await prisma.plannerConversation.findMany({
      where: { userId: session.userId },
      include: { messages: true, feedback: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      conversations,
      exportedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[API: GET /api/account/ai-history] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to export AI history' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const deleted = await prisma.plannerConversation.deleteMany({
      where: { userId: session.userId },
    });

    await prisma.plannerFeedback.deleteMany({
      where: { userId: session.userId },
    });

    return NextResponse.json({
      success: true,
      message: 'Your entire AI planning and conversation history has been permanently deleted.',
      deletedCount: deleted.count,
    });
  } catch (err: any) {
    console.error('[API: DELETE /api/account/ai-history] Error:', err);
    return NextResponse.json({ success: false, error: 'Failed to delete AI history' }, { status: 500 });
  }
}
