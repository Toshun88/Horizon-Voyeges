const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashSeedPassword(pw) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `$scrypt$N=16384,r=8,p=1$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function encryptSeedField(plain) {
  const keyHex =
    process.env.DATA_ENCRYPTION_KEY ||
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const key = Buffer.from(keyHex.slice(0, 64), 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let enc = cipher.update(plain, 'utf8', 'hex');
  enc += cipher.final('hex');
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${tag.toString('hex')}:${enc}`;
}

async function run() {
  await prisma.traveler.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.create({
    data: {
      email: 'admin@horizonvoyages.com',
      passwordHash: hashSeedPassword('HorizonAdmin2026!'),
      name: 'Operations Manager',
      phone: '+8801711000000',
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      role: 'ADMIN',
      status: 'ACTIVE',
      totpEnabled: true,
      totpSecretEncrypted: encryptSeedField('JBSWY3DPEHPK3PXP'),
      termsAcceptedAt: new Date(),
    },
  });

  await prisma.user.create({
    data: {
      email: 'staff@horizonvoyages.com',
      passwordHash: hashSeedPassword('HorizonStaff2026!'),
      name: 'Kamal Hossain (Staff)',
      phone: '+8801711000011',
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      role: 'STAFF',
      status: 'ACTIVE',
      totpEnabled: true,
      totpSecretEncrypted: encryptSeedField('JBSWY3DPEHPK3PXP'),
      termsAcceptedAt: new Date(),
    },
  });

  await prisma.user.create({
    data: {
      email: 'agent@horizonvoyages.com',
      passwordHash: hashSeedPassword('HorizonAgent2026!'),
      name: 'Bengal Wings B2B Agency',
      phone: '+8801711000022',
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      role: 'AGENT',
      status: 'ACTIVE',
      termsAcceptedAt: new Date(),
      agentProfile: {
        create: {
          agencyName: 'Bengal Wings Travel & Tours Ltd.',
          tradeLicenseNo: 'TRAD/DNCC/048192/2024',
          civilAviationNo: 'ATAB-1924',
          contactPerson: 'Rafiqul Islam',
          businessPhone: '+8801711000022',
          businessAddress: 'Banani Road 11, Dhaka-1213',
          commissionRatePercent: 6.5,
          creditLimitPaisa: 10000000, // BDT 100,000
          usedCreditPaisa: 1250000,   // BDT 12,500
          approvalStatus: 'APPROVED',
          approvedBy: 'admin@horizonvoyages.com',
          approvedAt: new Date(),
        },
      },
    },
  });

  const demo = await prisma.user.create({
    data: {
      email: 'traveler@horizonvoyages.com',
      passwordHash: hashSeedPassword('HorizonTravel2026!'),
      name: 'Tanvir Ahmed',
      phone: '+8801819123456',
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      role: 'CUSTOMER',
      status: 'ACTIVE',
      loyaltyPoints: 1250,
      referralCode: 'TANVIR2026',
      termsAcceptedAt: new Date(),
      travelers: {
        create: [
          {
            title: 'MR',
            firstName: 'Tanvir',
            lastName: 'Ahmed',
            fullNameOnId: 'TANVIR AHMED',
            dateOfBirth: '1992-05-14',
            gender: 'MALE',
            nationality: 'Bangladeshi',
            idType: 'NID',
            idNumberEncrypted: encryptSeedField('1992456789123'),
            idNumberMasked: '*********9123',
            passportNumber: '*****2910',
            passportExpiry: '2031-10-20',
            nidNumber: '*********9123',
            encryptedData: encryptSeedField(
              JSON.stringify({ nid: '1992456789123', passport: 'A08472910' })
            ),
            relationship: 'SELF',
            isPrimary: true,
            isDefault: true,
          },
          {
            title: 'MRS',
            firstName: 'Nusrat',
            lastName: 'Jahan',
            fullNameOnId: 'NUSRAT JAHAN',
            dateOfBirth: '1995-08-22',
            gender: 'FEMALE',
            nationality: 'Bangladeshi',
            idType: 'PASSPORT',
            idNumberEncrypted: encryptSeedField('A09341280'),
            idNumberMasked: '*****1280',
            passportNumber: '*****1280',
            passportExpiry: '2032-04-15',
            nidNumber: '*********6543',
            encryptedData: encryptSeedField(
              JSON.stringify({ nid: '1995321876543', passport: 'A09341280' })
            ),
            relationship: 'SPOUSE',
            isPrimary: false,
            isDefault: false,
          },
        ],
      },
      notificationPref: {
        create: {
          bookingUpdatesEmail: true,
          bookingUpdatesSms: true,
          bookingUpdatesWhatsapp: true,
          tripRemindersEmail: true,
          tripRemindersSms: true,
          offersEmail: false,
          newsletterEmail: false,
        },
      },
      coupons: {
        create: [
          {
            code: 'WELCOME500',
            title: 'Welcome Member Bonus — ৳500 Off Flights & Hotels',
            discountType: 'FIXED',
            discountValue: 500,
            minSpendBDT: 3500,
            maxDiscountBDT: 500,
            expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          },
        ],
      },
      wishlistItems: {
        create: [
          {
            itemType: 'HOTEL',
            itemSlug: 'sayeman-beach-resort',
            itemTitle: 'Sayeman Beach Resort — Cox’s Bazar',
          },
          {
            itemType: 'PACKAGE',
            itemSlug: 'coxs-bazar-3d2n-romantic-beach-escapade',
            itemTitle: 'Cox’s Bazar 3D/2N Beach Escapade',
          },
        ],
      },
    },
  });

  await prisma.booking.updateMany({
    where: { guestEmail: 'traveler@horizonvoyages.com' },
    data: { userId: demo.id },
  });

  console.log('✓ Auth users (CUSTOMER, AGENT, STAFF, ADMIN) and encrypted travelers seeded cleanly!');
  await prisma.$disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
