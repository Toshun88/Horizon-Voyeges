import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const lead = await prisma.crmLead.findUnique({
      where: { id },
      include: {
        customer: true,
        quotes: true,
        tasks: { orderBy: { dueDate: 'asc' } },
      },
    });

    if (!lead) {
      return NextResponse.json({ success: false, error: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead });
  } catch (error: any) {
    console.error('Error fetching lead details:', error);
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
    const { stage, winLossReason, notes, assignedStaffName } = body;

    const updateData: any = {};
    if (stage) {
      if ((stage === 'WON' || stage === 'LOST') && (!winLossReason || !winLossReason.trim())) {
        return NextResponse.json(
          { success: false, error: 'A win/loss reason is required when closing a lead' },
          { status: 400 }
        );
      }
      updateData.stage = stage;
      if (winLossReason) updateData.winLossReason = winLossReason.trim();
    }
    if (notes) updateData.notes = notes;
    if (assignedStaffName) updateData.assignedStaffName = assignedStaffName;

    const updated = await prisma.crmLead.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (error: any) {
    console.error('Error updating lead:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
