import prisma from './prisma';

export interface EnqueueOptions {
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  recipient: string;
  title: string;
  payload: any;
}

export class NotificationQueue {
  /**
   * Enqueue a notification job for asynchronous delivery
   */
  static async enqueue(options: EnqueueOptions): Promise<string> {
    const job = await prisma.notificationJob.create({
      data: {
        channel: options.channel,
        recipient: options.recipient,
        title: options.title,
        payloadJson: JSON.stringify(options.payload),
        status: 'PENDING',
        attempts: 0,
        maxAttempts: 3,
      },
    });

    return job.id;
  }

  /**
   * Process pending notification jobs (can be invoked by background worker or cron)
   */
  static async processPendingJobs(
    sendHandler: (job: { channel: string; recipient: string; title: string; payload: any }) => Promise<boolean>
  ): Promise<{ processed: number; success: number; failed: number }> {
    const pending = await prisma.notificationJob.findMany({
      where: { status: 'PENDING' },
      take: 20,
    });

    let success = 0;
    let failed = 0;

    for (const job of pending) {
      try {
        const payload = JSON.parse(job.payloadJson);
        const isSent = await sendHandler({
          channel: job.channel,
          recipient: job.recipient,
          title: job.title,
          payload,
        });

        if (isSent) {
          await prisma.notificationJob.update({
            where: { id: job.id },
            data: { status: 'SENT' },
          });
          success++;
        } else {
          throw new Error('Sender returned false');
        }
      } catch (err: any) {
        failed++;
        const nextAttempts = job.attempts + 1;
        const newStatus = nextAttempts >= job.maxAttempts ? 'DEAD_LETTER' : 'PENDING';

        await prisma.notificationJob.update({
          where: { id: job.id },
          data: {
            attempts: nextAttempts,
            status: newStatus,
            lastError: err.message,
          },
        });
      }
    }

    return { processed: pending.length, success, failed };
  }
}
