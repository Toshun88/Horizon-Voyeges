import prisma from '@/lib/prisma';
import { notificationProvider } from '@/services';

export type AuthTemplateType =
  | 'WELCOME'
  | 'VERIFY_EMAIL'
  | 'OTP_SMS'
  | 'PASSWORD_RESET'
  | 'PASSWORD_CHANGED'
  | 'NEW_DEVICE_LOGIN'
  | 'CONTACT_CHANGED'
  | 'ACCOUNT_DELETION_SCHEDULED'
  | 'ACCOUNT_DELETION_COMPLETED'
  | 'BOOKING_LINK_CONFIRMED';

export interface AuthNotificationContext {
  locale?: 'en' | 'bn';
  recipientEmail?: string;
  recipientPhone?: string;
  userName?: string;
  otpCode?: string;
  actionUrl?: string;
  deviceName?: string;
  mergedBookingCount?: number;
  couponCode?: string;
}

export function renderAuthTemplate(
  type: AuthTemplateType,
  ctx: AuthNotificationContext
): { subject: string; body: string } {
  const isBn = ctx.locale === 'bn';
  const name = ctx.userName || (isBn ? 'ভ্রমণকারী' : 'Traveler');

  switch (type) {
    case 'WELCOME':
      return isBn
        ? {
            subject: 'হরাইজন ভয়েজেস-এ স্বাগতম! আপনার অ্যাকাউন্ট তৈরি হয়েছে',
            body: `স্বাগতম ${name}! হরাইজন ভয়েজেস পরিবারে যুক্ত হওয়ার জন্য ধন্যবাদ। ${
              ctx.couponCode ? `আপনার স্বাগতম ডিসকাউন্ট কোড: ${ctx.couponCode}` : ''
            }`,
          }
        : {
            subject: 'Welcome to Horizon Voyages! Your Account is Ready',
            body: `Welcome ${name}! Thank you for joining Horizon Voyages Bangladesh. ${
              ctx.couponCode ? `Use your welcome promo code: ${ctx.couponCode}` : ''
            }`,
          };

    case 'VERIFY_EMAIL':
      return isBn
        ? {
            subject: 'হরাইজন ভয়েজেস: আপনার ইমেইল যাচাই করুন',
            body: `প্রিয় ${name}, আপনার ইমেইল যাচাই করতে এই কোড বা লিংকটি ব্যবহার করুন: ${ctx.otpCode || ctx.actionUrl || ''}`,
          }
        : {
            subject: 'Horizon Voyages: Verify Your Email Address',
            body: `Hello ${name}, please verify your email using code/link: ${ctx.otpCode || ctx.actionUrl || ''}`,
          };

    case 'OTP_SMS':
      return isBn
        ? {
            subject: 'Horizon Voyages OTP',
            body: `আপনার হরাইজন ভয়েজেস যাচাইকরণ কোড হলো ${ctx.otpCode}। মেয়াদ ৫ মিনিট। কারো সাথে কোডটি শেয়ার করবেন না।`,
          }
        : {
            subject: 'Horizon Voyages OTP',
            body: `Your Horizon Voyages verification code is ${ctx.otpCode}. Valid for 5 minutes. Never share this code.`,
          };

    case 'PASSWORD_RESET':
      return isBn
        ? {
            subject: 'পাসওয়ার্ড রিসেট অনুরোধ — হরাইজন ভয়েজেস',
            body: `প্রিয় ${name}, আপনার পাসওয়ার্ড রিসেট কোড/লিংক: ${ctx.otpCode || ctx.actionUrl}। মেয়াদ ৩০ মিনিট।`,
          }
        : {
            subject: 'Password Reset Request — Horizon Voyages',
            body: `Hello ${name}, use this single-use reset code/link within 30 minutes: ${ctx.otpCode || ctx.actionUrl}`,
          };

    case 'PASSWORD_CHANGED':
      return isBn
        ? {
            subject: 'নিরাপত্তা সতর্কতা: পাসওয়ার্ড পরিবর্তন হয়েছে',
            body: `প্রিয় ${name}, আপনার অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করা হয়েছে এবং সব সক্রিয় সেশন লগআউট করা হয়েছে।`,
          }
        : {
            subject: 'Security Alert: Your Password Was Changed',
            body: `Hello ${name}, your Horizon Voyages password was changed and all other active sessions were signed out.`,
          };

    case 'NEW_DEVICE_LOGIN':
      return isBn
        ? {
            subject: 'নতুন ডিভাইস থেকে লগইন শনাক্ত হয়েছে',
            body: `প্রিয় ${name}, একটি নতুন ডিভাইস (${ctx.deviceName || 'Web Browser'}) থেকে আপনার অ্যাকাউন্টে লগইন করা হয়েছে।`,
          }
        : {
            subject: 'Security Alert: New Device Sign-In Detected',
            body: `Hello ${name}, your account was signed into from ${ctx.deviceName || 'a new browser/device'}.`,
          };

    case 'CONTACT_CHANGED':
      return isBn
        ? {
            subject: 'নিরাপত্তা বিজ্ঞপ্তি: যোগাযোগের তথ্য আপডেট হয়েছে',
            body: `প্রিয় ${name}, আপনার অ্যাকাউন্টের ইমেইল বা ফোন নম্বর সফলভাবে পরিবর্তন করা হয়েছে।`,
          }
        : {
            subject: 'Security Notice: Contact Details Updated',
            body: `Hello ${name}, your registered email or phone number has been updated.`,
          };

    case 'ACCOUNT_DELETION_SCHEDULED':
      return isBn
        ? {
            subject: 'অ্যাকাউন্ট মুছে ফেলার অনুরোধ গ্রহণ করা হয়েছে',
            body: `প্রিয় ${name}, আপনার অ্যাকাউন্টটি ১৪ দিনের গ্রেস পিরিয়ডের পর স্থায়ীভাবে অ্যানোনিমাইজ করা হবে।`,
          }
        : {
            subject: 'Account Deletion Scheduled (14-Day Grace Period)',
            body: `Hello ${name}, your account is scheduled for deletion and anonymization in 14 days. Sign in anytime to cancel.`,
          };

    case 'ACCOUNT_DELETION_COMPLETED':
      return isBn
        ? {
            subject: 'আপনার অ্যাকাউন্টের ব্যক্তিগত তথ্য মুছে ফেলা হয়েছে',
            body: `আপনার অনুরোধ অনুযায়ী ব্যক্তিগত তথ্য অ্যানোনিমাইজ করা হয়েছে।`,
          }
        : {
            subject: 'Your Account Personal Data Has Been Anonymized',
            body: `Your personal profile data has been anonymized while retaining legally required tax invoice records.`,
          };

    case 'BOOKING_LINK_CONFIRMED':
      return isBn
        ? {
            subject: 'গেস্ট বুকিং আপনার অ্যাকাউন্টে যুক্ত হয়েছে',
            body: `প্রিয় ${name}, ${ctx.mergedBookingCount || 1}টি পূর্ববর্তী বুকিং আপনার অ্যাকাউন্টে যুক্ত করা হয়েছে।`,
          }
        : {
            subject: 'Guest Bookings Linked to Your Account',
            body: `Hello ${name}, ${ctx.mergedBookingCount || 1} previous guest booking(s) have been verified and linked to your account.`,
          };
  }
}

export async function dispatchAuthNotification(
  type: AuthTemplateType,
  ctx: AuthNotificationContext
): Promise<{ queued: boolean; jobId?: string }> {
  const { subject, body } = renderAuthTemplate(type, ctx);
  const channel = type === 'OTP_SMS' || (!ctx.recipientEmail && ctx.recipientPhone) ? 'SMS' : 'EMAIL';
  const recipient = channel === 'SMS' ? ctx.recipientPhone || '' : ctx.recipientEmail || '';

  if (!recipient) return { queued: false };

  try {
    const job = await prisma.notificationJob.create({
      data: {
        channel,
        recipient,
        title: subject,
        payloadJson: JSON.stringify({
          type,
          locale: ctx.locale || 'en',
          subject,
          // Never store raw OTP or reset links in notification logs
          bodyRedacted: body.replace(/\b\d{6}\b/g, '[OTP-REDACTED]'),
        }),
        status: 'PENDING',
        attempts: 1,
      },
    });

    if (channel === 'SMS') {
      await notificationProvider.sendBookingSms({
        recipientEmail: ctx.recipientEmail || 'noreply@horizonvoyages.com',
        recipientPhone: recipient,
        bookingReference: 'AUTH',
        title: subject,
        summary: body,
        amount: 0,
      });
    } else {
      await notificationProvider.sendBookingEmail({
        recipientEmail: recipient,
        recipientPhone: ctx.recipientPhone || '',
        bookingReference: 'AUTH',
        title: subject,
        summary: body,
        amount: 0,
      });
    }

    await prisma.notificationJob.update({
      where: { id: job.id },
      data: { status: 'SENT' },
    });

    return { queued: true, jobId: job.id };
  } catch (err) {
    console.warn('[AuthNotification] Delivery warning:', (err as Error).message);
    return { queued: false };
  }
}
