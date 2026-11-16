import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { content, authorName = 'Agent' } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ success: false, error: 'Note content is required' }, { status: 400 });
    }

    const note = await prisma.supportNote.create({
      data: {
        customerId: id,
        authorName,
        content: content.trim(),
      },
    });

    return NextResponse.json({ success: true, note });
  } catch (error: any) {
    console.error('Error creating customer note:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
