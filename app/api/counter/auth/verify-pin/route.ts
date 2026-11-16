import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { verifyStaffPin, verifySupervisorPin } from '@/lib/counter/counterService';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !['STAFF', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Staff or Admin session required' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { pin, type = 'UNLOCK', requiredPermission = 'SHIFT_APPROVE' } = body;

    if (!pin || pin.length < 4) {
      return NextResponse.json({ success: false, error: 'Enter a valid 4-digit PIN' }, { status: 400 });
    }

    if (type === 'UNLOCK') {
      const isValid = await verifyStaffPin(session.userId, pin);
      if (!isValid) {
        return NextResponse.json({ success: false, error: 'Incorrect PIN' }, { status: 401 });
      }
      return NextResponse.json({ success: true, message: 'Screen unlocked' });
    }

    if (type === 'SUPERVISOR') {
      const check = await verifySupervisorPin(pin, requiredPermission);
      if (!check.valid) {
        return NextResponse.json(
          { success: false, error: check.error || 'Supervisor authorization denied' },
          { status: 403 }
        );
      }
      return NextResponse.json({
        success: true,
        supervisor: check.supervisor,
        message: 'Supervisor authorization verified',
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid verification type' }, { status: 400 });
  } catch (error: any) {
    console.error('Error verifying PIN:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
