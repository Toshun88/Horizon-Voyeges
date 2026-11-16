import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, description, dueDate, priority = 'MEDIUM', assignedStaffName } = body;

    if (!title || !title.trim() || !dueDate) {
      return NextResponse.json({ success: false, error: 'Title and due date are required' }, { status: 400 });
    }

    const task = await prisma.crmTask.create({
      data: {
        customerId: id,
        title: title.trim(),
        description: description?.trim() || null,
        dueDate: new Date(dueDate),
        priority,
        assignedStaffName: assignedStaffName || 'Assigned Officer',
        status: 'PENDING',
      },
    });

    return NextResponse.json({ success: true, task });
  } catch (error: any) {
    console.error('Error creating CRM task:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
