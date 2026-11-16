import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateSlaDeadline } from '@/lib/crm/slaEngine';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const category = searchParams.get('category');
    const assignedStaffId = searchParams.get('assignedStaffId');
    const isBreached = searchParams.get('isBreached');
    const search = searchParams.get('search');

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (priority && priority !== 'ALL') where.priority = priority;
    if (category && category !== 'ALL') where.category = category;
    if (assignedStaffId) {
      if (assignedStaffId === 'UNASSIGNED') where.assignedStaffId = null;
      else where.assignedStaffId = assignedStaffId;
    }
    if (isBreached === 'true') {
      where.OR = [{ isFirstResponseBreached: true }, { isResolutionBreached: true }];
    }
    if (search) {
      where.OR = [
        { ticketNumber: { contains: search } },
        { subject: { contains: search } },
        { customer: { name: { contains: search } } },
        { customer: { primaryPhone: { contains: search } } },
      ];
    }

    const tickets = await prisma.supportTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            primaryPhone: true,
            primaryEmail: true,
            isVip: true,
          },
        },
        booking: {
          select: {
            id: true,
            bookingReference: true,
            bookingType: true,
            status: true,
          },
        },
        team: true,
      },
    });

    return NextResponse.json({ success: true, count: tickets.length, tickets });
  } catch (error: any) {
    console.error('Error querying support tickets:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customerId,
      bookingId,
      conversationId,
      category = 'GENERAL',
      priority = 'MEDIUM',
      subject,
      description,
      assignedStaffId,
      assignedStaffName,
      teamId,
      createdBy = 'Agent',
    } = body;

    if (!subject || !subject.trim()) {
      return NextResponse.json({ success: false, error: 'Subject is required' }, { status: 400 });
    }

    // Generate unique sequential ticket number e.g. TCK-2026-0002
    const count = await prisma.supportTicket.count();
    const ticketNumber = `TCK-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    // Look up SLA policy
    let slaPolicy = await prisma.slaPolicy.findFirst({
      where: {
        OR: [
          { category, priority },
          { category },
          { isDefault: true },
        ],
      },
      orderBy: { isDefault: 'asc' }, // Prefer specific match
    });

    if (!slaPolicy) {
      slaPolicy = await prisma.slaPolicy.findFirst({ where: { isDefault: true } });
    }

    const firstResponseMins = slaPolicy?.firstResponseTimeMins || 60;
    const resolutionMins = slaPolicy?.resolutionTimeMins || 480;

    const now = new Date();
    const firstResponseDueAt = calculateSlaDeadline(now, firstResponseMins);
    const resolutionDueAt = calculateSlaDeadline(now, resolutionMins);

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber,
        customerId: customerId || null,
        bookingId: bookingId || null,
        conversationId: conversationId || null,
        category,
        priority,
        status: 'NEW',
        subject: subject.trim(),
        description: description?.trim() || null,
        assignedStaffId: assignedStaffId || null,
        assignedStaffName: assignedStaffName || null,
        teamId: teamId || null,
        slaPolicyId: slaPolicy?.id || null,
        firstResponseDueAt,
        resolutionDueAt,
        events: {
          create: [
            {
              eventType: 'STATUS_CHANGE',
              actorName: createdBy,
              oldValue: null,
              newValue: 'NEW',
              notes: 'Ticket created',
            },
          ],
        },
      },
      include: {
        customer: true,
        booking: true,
      },
    });

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    console.error('Error creating support ticket:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
