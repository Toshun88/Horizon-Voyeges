import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerConfig } from '@/lib/serverConfig';
import { InventoryLockManager } from '@/lib/inventoryLock';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getServerConfig();
    const passcode = searchParams.get('passcode') || request.headers.get('x-admin-passcode');

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    const hotels = await prisma.hotel.findMany({
      include: { rooms: true },
      take: 20,
    });

    const activeLocks = await prisma.inventoryLock.findMany({
      where: { expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({
      success: true,
      hotels,
      activeLocks,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const config = getServerConfig();
    const body = await request.json();
    const { passcode, action, lockKey } = body;

    if (passcode !== config.ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (action === 'RELEASE_LOCK' && lockKey) {
      await InventoryLockManager.releaseLock(lockKey);
      return NextResponse.json({ success: true, message: `Lock ${lockKey} released` });
    }

    if (action === 'CLEAN_EXPIRED_LOCKS') {
      const count = await InventoryLockManager.releaseExpiredLocks();
      return NextResponse.json({ success: true, count, message: `Cleaned ${count} expired locks` });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}
