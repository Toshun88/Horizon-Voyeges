import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            customerTags: { include: { tag: true } },
          },
        },
        booking: {
          include: {
            items: true,
            payments: true,
            refunds: true,
          },
        },
        events: {
          orderBy: { createdAt: 'desc' },
        },
        notes: {
          orderBy: { createdAt: 'desc' },
        },
        surveyResponses: true,
        slaPolicy: true,
        team: true,
      },
    });

    if (!ticket) {
      return NextResponse.json({ success: false, error: 'Ticket not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    console.error('Error fetching ticket:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const {
      status,
      priority,
      assignedStaffId,
      assignedStaffName,
      resolutionNotes,
      actorName = 'Staff Agent',
      noteContent,
    } = body;

    const existing = await prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Ticket not found' }, { status: 404 });
    }

    const updateData: any = {};
    const eventsToCreate: any[] = [];

    // 1. Status change
    if (status && status !== existing.status) {
      if (status === 'RESOLVED' && (!resolutionNotes || !resolutionNotes.trim())) {
        return NextResponse.json(
          { success: false, error: 'Resolution notes are strictly required when marking a ticket as RESOLVED' },
          { status: 400 }
        );
      }

      updateData.status = status;
      if (status === 'RESOLVED') {
        updateData.resolvedAt = new Date();
        updateData.resolutionNotes = resolutionNotes.trim();
        if (existing.resolutionDueAt && new Date() > existing.resolutionDueAt) {
          updateData.isResolutionBreached = true;
        }
      }

      eventsToCreate.push({
        eventType: 'STATUS_CHANGE',
        actorName,
        oldValue: existing.status,
        newValue: status,
        notes: resolutionNotes || null,
      });
    }

    // 2. Priority change
    if (priority && priority !== existing.priority) {
      updateData.priority = priority;
      eventsToCreate.push({
        eventType: 'PRIORITY_CHANGE',
        actorName,
        oldValue: existing.priority,
        newValue: priority,
      });
    }

    // 3. Reassign
    if (assignedStaffId !== undefined && assignedStaffId !== existing.assignedStaffId) {
      updateData.assignedStaffId = assignedStaffId;
      updateData.assignedStaffName = assignedStaffName || null;
      eventsToCreate.push({
        eventType: 'REASSIGNED',
        actorName,
        oldValue: existing.assignedStaffName || 'Unassigned',
        newValue: assignedStaffName || 'Unassigned',
      });
    }

    // 4. Add Internal Note if provided
    if (noteContent && noteContent.trim()) {
      await prisma.supportNote.create({
        data: {
          ticketId: id,
          customerId: existing.customerId,
          authorName: actorName,
          content: noteContent.trim(),
        },
      });
      eventsToCreate.push({
        eventType: 'NOTE_ADDED',
        actorName,
        oldValue: null,
        newValue: null,
        notes: 'Internal note added',
      });
    }

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...updateData,
        events: eventsToCreate.length > 0 ? { create: eventsToCreate } : undefined,
      },
      include: {
        events: { orderBy: { createdAt: 'desc' } },
        notes: { orderBy: { createdAt: 'desc' } },
      },
    });

    return NextResponse.json({ success: true, ticket: updated });
  } catch (error: any) {
    console.error('Error updating ticket:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
