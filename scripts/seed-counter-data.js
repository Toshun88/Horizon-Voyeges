/**
 * Horizon Voyages - Staff Counter System Seed Script
 * Seeds default branches, counters, staff profiles, corporate accounts & walk-in customers
 */

const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

// Hash a 4-digit PIN using scrypt
function hashPin(pin) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1 });
  return `$scrypt$N=16384,r=8,p=1$${salt.toString('hex')}$${derived.toString('hex')}`;
}

async function main() {
  console.log('--- SEEDING COUNTER BRANCHES & TERMINALS ---');

  // 1. Branches
  const gulshan = await prisma.branch.upsert({
    where: { code: 'BR-GULSHAN' },
    update: {},
    create: {
      code: 'BR-GULSHAN',
      name: 'Gulshan Flagship Counter',
      address: 'Level 4, Plot 12, Gulshan Avenue, Gulshan-1',
      city: 'Dhaka',
      phone: '+8801675360022',
      email: 'gulshan@horizonvoyages.com',
      status: 'ACTIVE',
    },
  });

  const ctg = await prisma.branch.upsert({
    where: { code: 'BR-CHATTOGRAM' },
    update: {},
    create: {
      code: 'BR-CHATTOGRAM',
      name: 'Chattogram Agrabad Branch',
      address: 'Finlay House, 11 Agrabad C/A',
      city: 'Chattogram',
      phone: '+8801712004488',
      email: 'ctg@horizonvoyages.com',
      status: 'ACTIVE',
    },
  });

  const airport = await prisma.branch.upsert({
    where: { code: 'BR-AIRPORT' },
    update: {},
    create: {
      code: 'BR-AIRPORT',
      name: 'Airport Terminal 1 Desk',
      address: 'Hazrat Shahjalal International Airport, Kurmitola',
      city: 'Dhaka',
      phone: '+8801819001122',
      email: 'airport@horizonvoyages.com',
      status: 'ACTIVE',
    },
  });

  console.log(`✓ Seeded Branches: ${gulshan.name}, ${ctg.name}, ${airport.name}`);

  // 2. Counters for Gulshan
  const counter1 = await prisma.counter.upsert({
    where: { branchId_code: { branchId: gulshan.id, code: 'COUNTER-01' } },
    update: {},
    create: {
      branchId: gulshan.id,
      code: 'COUNTER-01',
      name: 'Desk 1 - Front Counter (Bus & Launch)',
      location: 'Ground Floor, Main Entrance',
      printerType: 'THERMAL_80MM',
      status: 'ACTIVE',
    },
  });

  const counter2 = await prisma.counter.upsert({
    where: { branchId_code: { branchId: gulshan.id, code: 'COUNTER-02' } },
    update: {},
    create: {
      branchId: gulshan.id,
      code: 'COUNTER-02',
      name: 'Desk 2 - Flight & Train Counter',
      location: 'Level 4, East Wing',
      printerType: 'BOTH',
      status: 'ACTIVE',
    },
  });

  const counter3 = await prisma.counter.upsert({
    where: { branchId_code: { branchId: gulshan.id, code: 'COUNTER-03' } },
    update: {},
    create: {
      branchId: gulshan.id,
      code: 'COUNTER-03',
      name: 'Desk 3 - Corporate & Holiday VIP',
      location: 'Level 4, Executive Lounge',
      printerType: 'LASER_A4',
      status: 'ACTIVE',
    },
  });

  console.log(`✓ Seeded Counters for Gulshan: ${counter1.code}, ${counter2.code}, ${counter3.code}`);

  // 3. Link Staff Profiles to Users
  const staffUser = await prisma.user.findFirst({
    where: { email: 'staff@horizonvoyages.com' },
  });

  if (staffUser) {
    await prisma.staffProfile.upsert({
      where: { userId: staffUser.id },
      update: {
        branchId: gulshan.id,
        defaultCounterId: counter1.id,
        pinHash: hashPin('1234'), // Fast PIN 1234
      },
      create: {
        userId: staffUser.id,
        employeeCode: 'HV-STAFF-001',
        branchId: gulshan.id,
        defaultCounterId: counter1.id,
        pinHash: hashPin('1234'),
        commissionRatePercent: 1.5,
        maxDiscountPercentWithoutApproval: 5.0,
        maxRefundWithoutApprovalPaisa: 200000,
        permissions: JSON.stringify(['SELL', 'REFUND', 'REPRINT']),
      },
    });
    console.log(`✓ Seeded StaffProfile for staff@horizonvoyages.com (PIN: 1234)`);
  }

  const adminUser = await prisma.user.findFirst({
    where: { email: 'admin@horizonvoyages.com' },
  });

  if (adminUser) {
    await prisma.staffProfile.upsert({
      where: { userId: adminUser.id },
      update: {
        branchId: gulshan.id,
        defaultCounterId: counter2.id,
        pinHash: hashPin('9999'), // Supervisor PIN 9999
      },
      create: {
        userId: adminUser.id,
        employeeCode: 'HV-ADMIN-001',
        branchId: gulshan.id,
        defaultCounterId: counter2.id,
        pinHash: hashPin('9999'),
        commissionRatePercent: 0.0,
        maxDiscountPercentWithoutApproval: 50.0,
        maxRefundWithoutApprovalPaisa: 5000000,
        permissions: JSON.stringify(['SELL', 'REFUND', 'VOID', 'DISCOUNT_APPROVE', 'SHIFT_APPROVE', 'ADMIN']),
      },
    });
    console.log(`✓ Seeded StaffProfile for admin@horizonvoyages.com (PIN: 9999)`);
  }

  // 4. Corporate Accounts
  const corp1 = await prisma.corporateAccount.upsert({
    where: { accountCode: 'CORP-BRAC' },
    update: {},
    create: {
      accountCode: 'CORP-BRAC',
      companyName: 'BRAC Enterprises',
      contactPerson: 'Tanvir Ahmed',
      contactPhone: '+8801711998877',
      contactEmail: 'travel@brac.net',
      billingAddress: '75 Mohakhali, Dhaka-1212',
      creditLimitPaisa: BigInt(100000000), // ৳1,000,000
      usedCreditPaisa: BigInt(14500000),   // ৳145,000 used
      status: 'ACTIVE',
      paymentTermsDays: 30,
    },
  });

  const corp2 = await prisma.corporateAccount.upsert({
    where: { accountCode: 'CORP-SQUARE' },
    update: {},
    create: {
      accountCode: 'CORP-SQUARE',
      companyName: 'Square Pharmaceuticals PLC',
      contactPerson: 'Nusrat Jahan',
      contactPhone: '+8801819223344',
      contactEmail: 'admin@squaregroup.com',
      billingAddress: 'Square Centre, 48 Mohakhali C/A, Dhaka',
      creditLimitPaisa: BigInt(200000000), // ৳2,000,000
      usedCreditPaisa: BigInt(32000000),   // ৳320,000 used
      status: 'ACTIVE',
      paymentTermsDays: 45,
    },
  });

  console.log(`✓ Seeded Corporate Accounts: ${corp1.companyName}, ${corp2.companyName}`);

  // 5. Walk-in Customers
  const customer1 = await prisma.walkInCustomer.upsert({
    where: { phone: '+8801711223344' },
    update: {},
    create: {
      phone: '+8801711223344',
      name: 'Mahmudul Hasan',
      email: 'mahmudul.hasan@example.com',
      gender: 'MALE',
      marketingConsent: true,
      totalBookings: 3,
      totalSpentPaisa: BigInt(1850000), // ৳18,500
      loyaltyPoints: 180,
    },
  });

  const customer2 = await prisma.walkInCustomer.upsert({
    where: { phone: '+8801819556677' },
    update: {},
    create: {
      phone: '+8801819556677',
      name: 'Farzana Akhter',
      email: 'farzana.akhter@example.com',
      gender: 'FEMALE',
      marketingConsent: true,
      totalBookings: 1,
      totalSpentPaisa: BigInt(620000), // ৳6,200
      loyaltyPoints: 60,
    },
  });

  console.log(`✓ Seeded Walk-in Customers: ${customer1.name}, ${customer2.name}`);
  console.log('\n--- COUNTER SYSTEM SEED COMPLETED SUCCESSFULLY ---');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
