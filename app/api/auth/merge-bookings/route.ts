import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { verifyOtpCode, issueOtpCode } from '@/lib/auth/otp';
import { dispatchAuthNotification } from '@/services/notifications/authTemplates';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const user = session.user;
    const body = await req.json();
    const { action = 'VERIFY_AND_MERGE', otpCode } = body;

    const target = user.phone || user.email;
    if (!target) {
      return NextResponse.json({ success: false, error: 'No contact found on account' }, { status: 400 });
    }

    if (action === 'REQUEST_OTP') {
      const { plainCode } = await issueOtpCode({
        userId: user.id,
        target,
        channel: user.phone ? 'SMS' : 'EMAIL',
        purpose: 'MERGE_BOOKING',
      });

      await dispatchAuthNotification(user.phone ? 'OTP_SMS' : 'VERIFY_EMAIL', {
        locale: user.preferredLanguage === 'bn' ? 'bn' : 'en',
        recipientEmail: user.email || undefined,
        recipientPhone: user.phone || undefined,
        userName: user.name,
        otpCode: plainCode,
      });

      return NextResponse.json({
        success: true,
        message: 'Verification OTP sent to confirm guest booking ownership.',
      });
    }

    // Verify OTP before linking guest bookings
    const otpCheck = await verifyOtpCode({
      target,
      purpose: 'MERGE_BOOKING',
      code: otpCode || '',
    });

    if (!otpCheck.valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired OTP code.' },
        { status: 400 }
      );
    }

    const updated = await prisma.booking.updateMany({
      where: {
        userId: null,
        OR: [
          ...(user.email ? [{ guestEmail: user.email }] : []),
          ...(user.phone ? [{ guestPhone: user.phone }] : []),
        ],
      },
      data: {
        userId: user.id,
      },
    });

    await dispatchAuthNotification('BOOKING_LINK_CONFIRMED', {
      locale: user.preferredLanguage === 'bn' ? 'bn' : 'en',
      recipientEmail: user.email || undefined,
      recipientPhone: user.phone || undefined,
      userName: user.name,
      mergedBookingCount: updated.count,
    });

    await logSecurityEvent({
      userId: user.id,
      action: 'GUEST_BOOKINGS_MERGED',
      details: { mergedCount: updated.count },
    });

    return NextResponse.json({
      success: true,
      mergedCount: updated.count,
      message: `${updated.count} guest booking(s) verified and linked to your account.`,
    });
  } catch (err: any) {
    console.error('[Merge Bookings API] Error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to merge bookings' }, { status: 500 });
  }
}
