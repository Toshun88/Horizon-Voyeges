import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { WhatsAppAdapter, SmsAdapter } from '@/lib/crm/adapters';
import { CrmService } from '@/lib/crm/crmService';
import { calculateSlaDeadline } from '@/lib/crm/slaEngine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      bookingIds = [],
      disruptionReason,
      delayHours = 0,
      serviceTitle = 'Scheduled Trip',
      channel = 'WHATSAPP',
      staffName = 'Duty Officer',
    } = body;

    if (!disruptionReason || !disruptionReason.trim() || bookingIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Disruption reason and at least one booking are required' },
        { status: 400 }
      );
    }

    const bookings = await prisma.booking.findMany({
      where: { id: { in: bookingIds } },
      include: { user: true },
    });

    let notifiedCount = 0;
    let ticketsOpenedCount = 0;

    for (const b of bookings) {
      // 1. Resolve customer
      const { customer } = await CrmService.findOrCreateCustomer({
        name: b.guestName,
        phone: b.guestPhone,
        email: b.guestEmail,
        bookingRef: b.bookingReference,
        source: 'DISRUPTION_HANDLING',
      });

      // 2. Open Support Ticket
      const count = await prisma.supportTicket.count();
      const ticketNumber = `TCK-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

      const now = new Date();
      const firstResponseDueAt = calculateSlaDeadline(now, 15); // Urgent 15m
      const resolutionDueAt = calculateSlaDeadline(now, 120);   // 2 hours

      const ticket = await prisma.supportTicket.create({
        data: {
          ticketNumber,
          customerId: customer.id,
          bookingId: b.id,
          category: 'SCHEDULE_CHANGE_DISRUPTION',
          priority: 'URGENT',
          status: 'OPEN',
          subject: `Urgent Disruption: ${serviceTitle} (${b.bookingReference})`,
          description: `Schedule change alert triggered by ${staffName}. Reason: ${disruptionReason}. Delay: ${delayHours} hours. Passenger notified for rebooking or 100% full-waiver refund.`,
          firstResponseDueAt,
          resolutionDueAt,
          events: {
            create: [
              {
                eventType: 'STATUS_CHANGE',
                actorName: staffName,
                newValue: 'OPEN',
                notes: `Auto-opened by Schedule Disruption Manager for PNR ${b.bookingReference}`,
              },
            ],
          },
        },
      });
      ticketsOpenedCount++;

      // 3. Send Personalized Multi-Channel Message
      const messageContent =
        `Important Horizon Voyages Alert for ${b.guestName} (PNR: ${b.bookingReference}): ` +
        `Due to ${disruptionReason}, departure for ${serviceTitle} is affected. ` +
        `Ticket ${ticket.ticketNumber} has been opened for you. You are entitled to free date rescheduling or a 100% full waiver refund. ` +
        `Track or reply at: https://horizonvoyages.com/help/requests?verify=${encodeURIComponent(b.guestPhone)}`;

      if (channel === 'WHATSAPP') {
        const res = await WhatsAppAdapter.sendMessage({ to: b.guestPhone, content: messageContent });
        if (res.success) notifiedCount++;
      } else {
        const res = await SmsAdapter.sendSms({ to: b.guestPhone, content: messageContent });
        if (res.success) notifiedCount++;
      }
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'DISRUPTION_BROADCAST',
        actor: 'STAFF',
        entityType: 'BOOKING',
        entityId: 'BULK',
        severity: 'WARN',
        detailsJson: JSON.stringify({
          serviceTitle,
          disruptionReason,
          affectedCount: bookings.length,
          notifiedCount,
          ticketsOpenedCount,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Disruption handled: ${notifiedCount} passengers notified, ${ticketsOpenedCount} urgent tickets created!`,
      notifiedCount,
      ticketsOpenedCount,
    });
  } catch (error: any) {
    console.error('Error broadcasting disruption notices:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
