import { NotificationPayload } from '../interfaces';
import { getServerConfig } from '@/lib/serverConfig';

export class BangladeshSmsAdapter {
  async sendSms(payload: NotificationPayload): Promise<{ success: boolean; smsId: string }> {
    const config = getServerConfig();
    const smsId = `SMS-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Normalize phone number to 880XXXXXXXXXX format
    let cleanPhone = payload.recipientPhone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('01')) cleanPhone = '88' + cleanPhone;
    if (cleanPhone.startsWith('880') === false) cleanPhone = '880' + cleanPhone;

    const message = `Horizon Voyages: Your booking ${payload.bookingReference} is confirmed. Total: BDT ${payload.amount}. Manage: ${config.APP_BASE_URL}/manage-booking?pnr=${payload.bookingReference}. Hotline: +8809612004488`;

    try {
      if (config.SMS_API_KEY && config.SMS_API_KEY.includes('sandbox') === false) {
        const res = await fetch(config.SMS_BASE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: config.SMS_API_KEY,
            sender_id: config.SMS_SENDER_ID,
            contacts: cleanPhone,
            msg: message,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return { success: true, smsId: data.message_id || smsId };
        }
      }

      console.info(`[SMS Dispatch] Phone: ${cleanPhone} | Msg: ${message.slice(0, 70)}...`);
      return { success: true, smsId };
    } catch (e: any) {
      console.warn('[SMS Dispatch] Failed:', e.message);
      return { success: false, smsId: '' };
    }
  }
}
