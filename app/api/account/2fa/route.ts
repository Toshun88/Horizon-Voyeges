import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { generateTotpSecret, verifyTotpCode, generateRecoveryCodes } from '@/lib/auth/totp';
import { encryptData } from '@/lib/crypto';
import { logSecurityEvent } from '@/lib/auth/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const accountLabel = session.user.email || session.user.phone || session.user.name;
    const { secret, otpauthUri } = generateTotpSecret(accountLabel);

    return NextResponse.json({
      success: true,
      totpEnabled: session.user.totpEnabled,
      mandatoryForRole: session.user.role === 'ADMIN' || session.user.role === 'STAFF',
      setupSecret: secret,
      otpauthUri,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const { secret, code } = await req.json();
    if (!secret || !code || !verifyTotpCode(secret, code)) {
      return NextResponse.json(
        { success: false, error: 'Invalid 6-digit authenticator code. Please check your app clock.' },
        { status: 400 }
      );
    }

    const encryptedSecret = encryptData(secret);
    const { plainCodes, codeHashes } = generateRecoveryCodes(8);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.userId },
        data: {
          totpSecretEncrypted: encryptedSecret,
          totpEnabled: true,
        },
      }),
      prisma.twoFactorRecoveryCode.deleteMany({
        where: { userId: session.userId },
      }),
      ...codeHashes.map((codeHash) =>
        prisma.twoFactorRecoveryCode.create({
          data: {
            userId: session.userId,
            codeHash,
          },
        })
      ),
    ]);

    await logSecurityEvent({
      userId: session.userId,
      action: '2FA_ENABLED',
      details: { recoveryCodesIssued: plainCodes.length },
    });

    // Return backup codes ONCE at setup time
    return NextResponse.json({
      success: true,
      totpEnabled: true,
      recoveryCodes: plainCodes,
      message: 'Two-factor authentication is now active. Save your backup recovery codes in a safe place.',
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession(req);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    if (session.user.role === 'ADMIN' || session.user.role === 'STAFF') {
      return NextResponse.json(
        {
          success: false,
          error: 'Two-factor authentication is mandatory for ADMIN and STAFF accounts and cannot be disabled.',
        },
        { status: 403 }
      );
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.userId },
        data: { totpEnabled: false, totpSecretEncrypted: null },
      }),
      prisma.twoFactorRecoveryCode.deleteMany({
        where: { userId: session.userId },
      }),
    ]);

    await logSecurityEvent({
      userId: session.userId,
      action: '2FA_DISABLED',
    });

    return NextResponse.json({ success: true, totpEnabled: false });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
