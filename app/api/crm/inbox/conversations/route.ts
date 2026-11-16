import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'ACTIVE';
    const channel = searchParams.get('channel');
    const search = searchParams.get('search');
    const assignedStaffId = searchParams.get('assignedStaffId');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (channel && channel !== 'ALL') {
      where.channel = channel;
    }
    if (assignedStaffId) {
      if (assignedStaffId === 'UNASSIGNED') {
        where.assignedStaffId = null;
      } else {
        where.assignedStaffId = assignedStaffId;
      }
    }
    if (search) {
      where.OR = [
        { subject: { contains: search } },
        { lastMessageSnippet: { contains: search } },
        { customer: { name: { contains: search } } },
        { customer: { primaryPhone: { contains: search } } },
      ];
    }

    const conversations = await prisma.conversation.findMany({
      where,
      orderBy: { lastMessageAt: 'desc' },
      take: 50,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            primaryPhone: true,
            primaryEmail: true,
            isVip: true,
            language: true,
            preferredChannel: true,
          },
        },
        supportTickets: {
          select: {
            id: true,
            ticketNumber: true,
            status: true,
            priority: true,
            category: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, count: conversations.length, conversations });
  } catch (error: any) {
    console.error('Error fetching inbox conversations:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
