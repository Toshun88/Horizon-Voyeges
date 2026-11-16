import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const channel = searchParams.get('channel');

    const where: any = { isActive: true };
    if (category) where.category = category;
    if (channel && channel !== 'ALL') {
      where.OR = [{ channel: 'ALL' }, { channel }];
    }

    const templates = await prisma.messageTemplate.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    console.error('Error fetching message templates:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
