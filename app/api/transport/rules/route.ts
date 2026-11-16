import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const rules = await prisma.transportRule.findMany({
      where: category ? { category: category.toUpperCase() } : undefined,
      orderBy: { category: 'asc' },
    });

    return NextResponse.json({ success: true, count: rules.length, rules });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { ruleKey, ruleValue, title, description, officialSourceUrl } = await request.json();

    if (!ruleKey || ruleValue === undefined) {
      return NextResponse.json({ success: false, message: 'ruleKey and ruleValue are required' }, { status: 400 });
    }

    const updated = await prisma.transportRule.update({
      where: { ruleKey },
      data: {
        ruleValue: String(ruleValue),
        title: title || undefined,
        description: description || undefined,
        officialSourceUrl: officialSourceUrl || undefined,
        lastUpdatedAt: new Date(),
        lastVerifiedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, rule: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
