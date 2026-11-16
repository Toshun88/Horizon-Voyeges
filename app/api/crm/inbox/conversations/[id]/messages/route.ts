import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { WhatsAppAdapter, SmsAdapter, EmailAdapter } from '@/lib/crm/adapters';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const {
      content,
      isInternalNote = false,
      senderName = 'Support Agent',
      senderId,
      attachments,
    } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ success: false, error: 'Message content is required' }, { status: 400 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!conversation) {
      return NextResponse.json({ success: false, error: 'Conversation not found' }, { status: 404 });
    }

    let externalMessageId: string | null = null;
    let deliveryStatus = 'DELIVERED';

    // If it's an outbound message to the customer (not an internal note), dispatch via adapter
    if (!isInternalNote) {
      const recipientPhone = conversation.customer?.primaryPhone;
      const recipientEmail = conversation.customer?.primaryEmail;

      if (conversation.channel === 'WHATSAPP' && recipientPhone) {
        const result = await WhatsAppAdapter.sendMessage({
          to: recipientPhone,
          content,
        });
        externalMessageId = result.messageId;
        deliveryStatus = result.success ? 'SENT' : 'FAILED';
      } else if (conversation.channel === 'SMS' && recipientPhone) {
        const result = await SmsAdapter.sendSms({
          to: recipientPhone,
          content,
        });
        externalMessageId = result.messageId;
        deliveryStatus = result.success ? 'SENT' : 'FAILED';
      } else if (conversation.channel === 'EMAIL' && recipientEmail) {
        const result = await EmailAdapter.sendEmail({
          to: recipientEmail,
          subject: conversation.subject || 'Horizon Voyages Support',
          content,
        });
        externalMessageId = result.messageId;
        deliveryStatus = result.success ? 'SENT' : 'FAILED';
      }
    }

    // Create Message in DB
    const message = await prisma.message.create({
      data: {
        conversationId: id,
        senderType: 'AGENT',
        senderName,
        senderId: senderId || null,
        channel: conversation.channel,
        direction: 'OUTBOUND',
        content: content.trim(),
        isInternalNote,
        deliveryStatus,
        externalMessageId,
        attachmentsJson: attachments ? JSON.stringify(attachments) : null,
      },
    });

    // Update conversation snippet and timestamps
    await prisma.conversation.update({
      where: { id },
      data: {
        lastMessageAt: new Date(),
        lastMessageSnippet: isInternalNote ? `[Internal Note]: ${content.slice(0, 50)}` : content.slice(0, 60),
        unreadCountCustomer: isInternalNote ? conversation.unreadCountCustomer : conversation.unreadCountCustomer + 1,
      },
    });

    return NextResponse.json({ success: true, message });
  } catch (error: any) {
    console.error('Error sending message:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
