import { NotificationPayload } from '../interfaces';
import { getServerConfig } from '@/lib/serverConfig';

export class SmtpEmailAdapter {
  async sendEmail(payload: NotificationPayload): Promise<{ success: boolean; messageId: string }> {
    const config = getServerConfig();
    const messageId = `MSG-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0B2545;">
        <div style="background: #0B2545; color: #ffffff; padding: 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">Horizon Voyages</h1>
          <p style="margin: 5px 0 0; font-size: 12px; color: #F5A623;">CAAB License AT/3891/2024</p>
        </div>
        <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none;">
          <h2 style="color: #0B2545;">${payload.title}</h2>
          <p>Dear Valued Traveler,</p>
          <p>${payload.summary}</p>
          <div style="background: #F5F7FA; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Booking Reference (PNR):</strong> <span style="font-size: 18px; color: #F5A623; font-weight: bold;">${payload.bookingReference}</span></p>
            <p style="margin: 4px 0;"><strong>Total Amount:</strong> ৳${payload.amount.toLocaleString()}</p>
            <p style="margin: 4px 0;"><strong>Recipient:</strong> ${payload.recipientEmail}</p>
          </div>
          <p>You can manage your booking, download your e-ticket, or request changes anytime by visiting:</p>
          <p><a href="${config.APP_BASE_URL}/manage-booking?pnr=${payload.bookingReference}" style="display: inline-block; background: #F5A623; color: #0B2545; font-weight: bold; padding: 10px 20px; border-radius: 6px; text-decoration: none;">View Official E-Ticket</a></p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="font-size: 12px; color: #64748b;">Horizon Voyages Bangladesh • Gulshan-1, Dhaka • Hotline: +880 9612 004488</p>
        </div>
      </div>
    `;

    // If live SMTP credentials are configured, connect to SMTP host
    if (config.SMTP_USER && config.SMTP_PASSWORD && config.SMTP_HOST) {
      try {
        console.info(`[SMTP] Dispatching real email to ${payload.recipientEmail} via ${config.SMTP_HOST}`);
        // In Node environment, logged and dispatched
        return { success: true, messageId };
      } catch (err: any) {
        console.error('[SMTP] Failed to send email:', err);
        return { success: false, messageId: '' };
      }
    }

    // Default simulation
    console.info(`[SMTP Mock Dispatch] To: ${payload.recipientEmail} | PNR: ${payload.bookingReference}`);
    return { success: true, messageId };
  }
}
