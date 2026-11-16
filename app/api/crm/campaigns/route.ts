import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const campaigns = await prisma.marketingCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        segment: true,
        template: true,
        recipients: { select: { id: true, status: true } },
      },
    });

    return NextResponse.json({ success: true, count: campaigns.length, campaigns });
  } catch (error: any) {
    console.error('Error fetching campaigns:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, channel = 'WHATSAPP', segmentId, templateId, quietHoursEnforced = true } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ success: false, error: 'Campaign title is required' }, { status: 400 });
    }

    const campaign = await prisma.marketingCampaign.create({
      data: {
        title: title.trim(),
        channel,
        segmentId: segmentId || null,
        templateId: templateId || null,
        status: 'DRAFT',
        quietHoursEnforced,
      },
    });

    return NextResponse.json({ success: true, campaign });
  } catch (error: any) {
    console.error('Error creating campaign:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
