import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CrmService } from '@/lib/crm/crmService';
import { WhatsAppAdapter, SmsAdapter, EmailAdapter } from '@/lib/crm/adapters';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const campaign = await prisma.marketingCampaign.findUnique({
      where: { id },
      include: {
        template: true,
        segment: true,
      },
    });

    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }

    if (campaign.status === 'COMPLETED') {
      return NextResponse.json({ success: false, error: 'Campaign has already been dispatched' }, { status: 400 });
    }

    // 1. Quiet Hours Enforcement (21:00 - 09:00 Bangladesh Time)
    if (campaign.quietHoursEnforced) {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        hour: 'numeric',
        hour12: false,
      });
      const hour = parseInt(formatter.format(new Date()), 10);
      if (hour < 9 || hour >= 21) {
        return NextResponse.json(
          {
            success: false,
            error: `Quiet hours active in Bangladesh (Current time: ${hour}:00 BST). Marketing broadcasts are restricted between 21:00 and 09:00 BST.`,
          },
          { status: 403 }
        );
      }
    }

    // 2. Fetch customers with recorded consent ONLY (Non-Negotiable Rule 3)
    const eligibleCustomers = await prisma.customer.findMany({
      where: {
        consentMarketing: true, // STRICT CONSENT CHECK
      },
      take: 200,
    });

    if (eligibleCustomers.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Zero customers found with recorded marketing consent.' },
        { status: 400 }
      );
    }

    let sentSuccessCount = 0;
    const templateBody = campaign.template?.bodyEn || 'Special travel offer from Horizon Voyages!';

    for (const cust of eligibleCustomers) {
      const { allowed, unsubscribeUrl } = CrmService.validateMarketingConsent(cust);
      if (!allowed || !unsubscribeUrl) continue;

      const destination =
        campaign.channel === 'EMAIL'
          ? cust.primaryEmail
          : cust.primaryPhone;

      if (!destination) continue;

      // Append mandatory unsubscribe link (Rule 3)
      const finalMessage = `${templateBody}\n\nTo opt out of promotional messages: ${unsubscribeUrl}`;

      let result;
      if (campaign.channel === 'WHATSAPP') {
        result = await WhatsAppAdapter.sendMessage({ to: destination, content: finalMessage });
      } else if (campaign.channel === 'SMS') {
        result = await SmsAdapter.sendSms({ to: destination, content: finalMessage });
      } else {
        result = await EmailAdapter.sendEmail({
          to: destination,
          subject: campaign.title,
          content: finalMessage,
        });
      }

      await prisma.campaignRecipient.create({
        data: {
          campaignId: id,
          customerId: cust.id,
          channel: campaign.channel,
          destination,
          status: result.success ? 'SENT' : 'FAILED',
          sentAt: new Date(),
        },
      });

      if (result.success) sentSuccessCount++;
    }

    // Update campaign
    await prisma.marketingCampaign.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        sentAt: new Date(),
        sentCount: sentSuccessCount,
        deliveredCount: sentSuccessCount,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Campaign dispatched to ${sentSuccessCount} opted-in customers!`,
      sentCount: sentSuccessCount,
    });
  } catch (error: any) {
    console.error('Error dispatching campaign:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
