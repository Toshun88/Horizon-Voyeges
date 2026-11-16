import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';
import { DEFAULT_DHAKA_HOURS } from '@/lib/crm/slaEngine';
import { WhatsAppAdapter } from '@/lib/crm/adapters';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ channel: string }> }
) {
  try {
    const { channel } = await params;
    const body = await req.json();

    const normalizedChannel = channel.toUpperCase(); // WHATSAPP, SMS, EMAIL, WEB_CHAT, CONTACT_FORM

    let senderPhone = body.phone || body.from || body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.from;
    let senderEmail = body.email;
    let senderName = body.name || body.senderName || 'Customer';
    let messageContent = body.content || body.message || body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.text?.body || '';
    let bookingRef = body.bookingRef || body.bookingReference;
    let subject = body.subject || (bookingRef ? `Enquiry for ${bookingRef}` : 'New Customer Message');

    if (!messageContent && !bookingRef) {
      return NextResponse.json({ success: false, error: 'Empty message content' }, { status: 400 });
    }

    // 1. Auto-resolve or create Customer identity
    const { customer } = await CrmService.findOrCreateCustomer({
      name: senderName,
      phone: senderPhone,
      email: senderEmail,
      bookingRef,
      source: `INBOUND_${normalizedChannel}`,
    });

    // 2. Find existing active conversation for this customer on this channel, or create new
    let conversation = await prisma.conversation.findFirst({
      where: {
        customerId: customer.id,
        channel: normalizedChannel,
        status: { in: ['ACTIVE', 'SNOOZED'] },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          customerId: customer.id,
          channel: normalizedChannel,
          status: 'ACTIVE',
          subject,
          bookingId: bookingRef || null,
          lastMessageAt: new Date(),
          lastMessageSnippet: messageContent.slice(0, 60),
          unreadCountAgent: 1,
        },
      });
    }

    // 3. Append Inbound Message
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderType: 'CUSTOMER',
        senderName: customer.name,
        senderId: customer.id,
        channel: normalizedChannel,
        direction: 'INBOUND',
        content: messageContent,
        deliveryStatus: 'DELIVERED',
        externalMessageId: body.id || body.messageId || null,
      },
    });

    // 4. Update Conversation status and increment agent unread count
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        status: 'ACTIVE',
        lastMessageAt: new Date(),
        lastMessageSnippet: messageContent.slice(0, 60),
        unreadCountAgent: conversation.unreadCountAgent + 1,
      },
    });

    // 5. Business Hours Check & Out-of-Hours Auto-Acknowledgement
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      weekday: 'long',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const weekday = parts.find((p) => p.type === 'weekday')?.value.toLowerCase() || 'sunday';
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const curMins = hour * 60 + minute;

    const sched = DEFAULT_DHAKA_HOURS[weekday];
    let isOutsideHours = false;
    if (sched) {
      const [oH, oM] = sched.open.split(':').map(Number);
      const [cH, cM] = sched.close.split(':').map(Number);
      if (curMins < oH * 60 + oM || curMins >= cH * 60 + cM) {
        isOutsideHours = true;
      }
    } else {
      isOutsideHours = true;
    }

    if (isOutsideHours && normalizedChannel === 'WHATSAPP' && customer.primaryPhone) {
      const awayMsg =
        'Thank you for reaching Horizon Voyages. Our customer desk is currently closed. Our office hours are Sat-Thu: 9:00 AM - 9:00 PM BST, Fri: 2:00 PM - 9:00 PM BST. A travel concierge will attend to your request as soon as we open!';
      await WhatsAppAdapter.sendMessage({
        to: customer.primaryPhone,
        content: awayMsg,
      });

      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderType: 'SYSTEM',
          senderName: 'Horizon Auto-Responder',
          channel: 'WHATSAPP',
          direction: 'OUTBOUND',
          content: awayMsg,
        },
      });
    }

    return NextResponse.json({
      success: true,
      customerId: customer.id,
      conversationId: conversation.id,
      messageId: message.id,
      isOutsideHours,
    });
  } catch (error: any) {
    console.error('Error handling inbound webhook:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
