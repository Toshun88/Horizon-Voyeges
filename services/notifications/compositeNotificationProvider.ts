import {
  NotificationPayload,
  NotificationProvider,
} from '../interfaces';
import { SmtpEmailAdapter } from './smtpEmailAdapter';
import { BangladeshSmsAdapter } from './bangladeshSmsAdapter';
import { NotificationQueue } from '@/lib/notificationQueue';
import { getServerConfig } from '@/lib/serverConfig';

export class CompositeNotificationProvider implements NotificationProvider {
  private smtp = new SmtpEmailAdapter();
  private sms = new BangladeshSmsAdapter();

  async sendBookingEmail(payload: NotificationPayload): Promise<{ success: boolean; messageId: string }> {
    // 1. Enqueue job into DB queue for tracking
    try {
      await NotificationQueue.enqueue({
        channel: 'EMAIL',
        recipient: payload.recipientEmail,
        title: payload.title,
        payload,
      });
    } catch (e) {
      // Non-blocking if db queue fails
    }

    // 2. Dispatch email
    return this.smtp.sendEmail(payload);
  }

  async sendBookingSms(payload: NotificationPayload): Promise<{ success: boolean; smsId: string }> {
    try {
      await NotificationQueue.enqueue({
        channel: 'SMS',
        recipient: payload.recipientPhone,
        title: payload.title,
        payload,
      });
    } catch (e) {
      // Non-blocking
    }

    return this.sms.sendSms(payload);
  }

  getWhatsAppShareUrl(payload: NotificationPayload): string {
    const config = getServerConfig();
    const message = `Hello Horizon Voyages Concierge! I have a question regarding my booking Reference: *${payload.bookingReference}*. Route/Item: ${payload.title}. Manage link: ${config.APP_BASE_URL}/manage-booking?pnr=${payload.bookingReference}`;
    return `https://wa.me/8801675360022?text=${encodeURIComponent(message)}`;
  }
}
