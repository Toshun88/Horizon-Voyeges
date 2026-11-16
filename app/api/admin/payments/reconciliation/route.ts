import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { ReconciliationService } from '@/services/payments/reconciliationService';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Admin role required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get('date') || new Date().toISOString().slice(0, 10);

    const records = await prisma.reconciliationRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const safeRecords = records.map((r) => ({
      ...r,
      totalAmountPaisa: Number(r.totalAmountPaisa),
    }));

    return NextResponse.json({
      success: true,
      records: safeRecords,
      currentDate: dateStr,
    });
  } catch (error: any) {
    console.error('Reconciliation GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Admin role required' }, { status: 401 });
    }

    const body = await req.json();
    const dateStr = body.date || new Date().toISOString().slice(0, 10);

    const reports = await ReconciliationService.reconcileDate(dateStr);

    return NextResponse.json({
      success: true,
      date: dateStr,
      reports,
    });
  } catch (error: any) {
    console.error('Reconciliation POST error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
