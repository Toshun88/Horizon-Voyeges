import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            contactMethods: true,
            customerTags: {
              include: { tag: true },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
        supportTickets: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json({ success: false, error: 'Conversation not found' }, { status: 404 });
    }

    // Mark agent unread count as 0
    if (conversation.unreadCountAgent > 0) {
      await prisma.conversation.update({
        where: { id },
        data: { unreadCountAgent: 0 },
      });
    }

    // Fetch related bookings for this customer if customer exists
    let recentBookings: any[] = [];
    if (conversation.customerId) {
      const customer = conversation.customer;
      const phone = customer?.primaryPhone;
      const email = customer?.primaryEmail;

      recentBookings = await prisma.booking.findMany({
        where: {
          OR: [
            ...(customer?.userId ? [{ userId: customer.userId }] : []),
            ...(phone ? [{ guestPhone: phone }] : []),
            ...(email ? [{ guestEmail: email }] : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          items: true,
          payments: {
            select: { id: true, status: true, amount: true, gatewayName: true },
          },
        },
      });
    }

    // Masked customer summary for default display (Non-Negotiable Rule 1)
    const maskedCustomer = conversation.customer
      ? {
          id: conversation.customer.id,
          name: conversation.customer.name,
          maskedPhone: CrmService.maskPhone(conversation.customer.primaryPhone),
          maskedEmail: CrmService.maskEmail(conversation.customer.primaryEmail),
          maskedNid: CrmService.maskNid(conversation.customer.maskedNid),
          maskedPassport: CrmService.maskPassport(conversation.customer.maskedPassport),
          isVip: conversation.customer.isVip,
          preferredChannel: conversation.customer.preferredChannel,
          language: conversation.customer.language,
          totalBookingsCount: conversation.customer.totalBookingsCount,
          lifetimeValueBDT: Number(conversation.customer.lifetimeValuePaisa || 0) / 100,
          consentMarketing: conversation.customer.consentMarketing,
          tags: conversation.customer.customerTags.map((ct) => ct.tag),
        }
      : null;

    return NextResponse.json({
      success: true,
      conversation,
      customer: maskedCustomer,
      recentBookings,
    });
  } catch (error: any) {
    console.error('Error fetching conversation details:', error);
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

    const updateData: any = {};
    if (body.status) updateData.status = body.status;
    if (body.assignedStaffId !== undefined) {
      updateData.assignedStaffId = body.assignedStaffId;
      updateData.assignedStaffName = body.assignedStaffName || null;
    }
    if (body.subject) updateData.subject = body.subject;

    const updated = await prisma.conversation.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, conversation: updated });
  } catch (error: any) {
    console.error('Error updating conversation:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
