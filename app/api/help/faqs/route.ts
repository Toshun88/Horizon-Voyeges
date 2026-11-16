import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');

    const where: any = { isPublished: true };
    if (category && category !== 'ALL') where.category = category;
    if (search) {
      where.OR = [
        { titleEn: { contains: search } },
        { titleBn: { contains: search } },
        { contentEn: { contains: search } },
        { contentBn: { contains: search } },
      ];
    }

    const faqs = await prisma.fAQArticle.findMany({
      where,
      orderBy: [{ orderRank: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ success: true, count: faqs.length, faqs });
  } catch (error: any) {
    console.error('Error fetching FAQs:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
