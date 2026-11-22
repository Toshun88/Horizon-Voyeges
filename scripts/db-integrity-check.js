/**
 * Horizon Voyages - Comprehensive Database Integrity & Sanity Audit Script
 * Validates relational consistency, orphan detection, integer paisa prices,
 * payment & ticketing invariants, seat lock expirations, and train stoppage ordering.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const fs = require('fs');
const path = require('path');

async function runIntegrityAudit() {
  console.log('====================================================');
  console.log('  STARTING DATABASE INTEGRITY & SANITY AUDIT');
  console.log('====================================================\n');

  const findings = [];
  const stats = {};

  try {
    // 1. Check Orphan Rooms
    const allRooms = await prisma.room.findMany({ select: { id: true, hotelId: true } });
    const hotelIds = new Set((await prisma.hotel.findMany({ select: { id: true } })).map(h => h.id));
    const orphanRooms = allRooms.filter(r => !hotelIds.has(r.hotelId));
    stats.totalRooms = allRooms.length;
    stats.orphanRooms = orphanRooms.length;
    if (orphanRooms.length > 0) {
      findings.push({ rule: 'Orphan Rooms', severity: 'High', count: orphanRooms.length, details: orphanRooms.slice(0, 5) });
    }

    // 2. Check Orphan Transport Seats
    const allSeats = await prisma.transportSeat.findMany({ select: { id: true, tripId: true } });
    const tripIds = new Set((await prisma.transportTrip.findMany({ select: { id: true } })).map(t => t.id));
    const orphanSeats = allSeats.filter(s => s.tripId && !tripIds.has(s.tripId));
    stats.totalTransportSeats = allSeats.length;
    stats.orphanSeats = orphanSeats.length;
    if (orphanSeats.length > 0) {
      findings.push({ rule: 'Orphan Seats', severity: 'High', count: orphanSeats.length, details: orphanSeats.slice(0, 5) });
    }

    // 3. Check Orphan Booking Passengers
    const allPassengers = await prisma.passenger.findMany({ select: { id: true, bookingId: true } });
    const bookingIds = new Set((await prisma.booking.findMany({ select: { id: true } })).map(b => b.id));
    const orphanPassengers = allPassengers.filter(p => !bookingIds.has(p.bookingId));
    stats.totalPassengers = allPassengers.length;
    stats.orphanPassengers = orphanPassengers.length;
    if (orphanPassengers.length > 0) {
      findings.push({ rule: 'Orphan Passengers', severity: 'High', count: orphanPassengers.length, details: orphanPassengers.slice(0, 5) });
    }

    // 4. Check Orphan Payments
    const allPayments = await prisma.payment.findMany({ select: { id: true, bookingId: true, status: true, gatewayRef: true, amount: true, amountPaisa: true } });
    const orphanPayments = allPayments.filter(p => !bookingIds.has(p.bookingId));
    stats.totalPayments = allPayments.length;
    stats.orphanPayments = orphanPayments.length;
    if (orphanPayments.length > 0) {
      findings.push({ rule: 'Orphan Payments', severity: 'Blocker', count: orphanPayments.length, details: orphanPayments.slice(0, 5) });
    }

    // 5. Invariant: Payments marked PAID must have gatewayRef
    const unverifiedPaid = allPayments.filter(p => p.status === 'PAID' && (!p.gatewayRef || p.gatewayRef.trim() === ''));
    stats.unverifiedPaidPayments = unverifiedPaid.length;
    if (unverifiedPaid.length > 0) {
      findings.push({ rule: 'PAID Payment without Gateway Reference', severity: 'Blocker', count: unverifiedPaid.length, details: unverifiedPaid });
    }

    // 6. Check Orphan Tickets
    const allTickets = await prisma.ticket.findMany({ select: { id: true, bookingId: true, status: true, ticketNumber: true } });
    const orphanTickets = allTickets.filter(t => !bookingIds.has(t.bookingId));
    stats.totalTickets = allTickets.length;
    stats.orphanTickets = orphanTickets.length;
    if (orphanTickets.length > 0) {
      findings.push({ rule: 'Orphan Tickets', severity: 'Blocker', count: orphanTickets.length, details: orphanTickets.slice(0, 5) });
    }

    // 7. Invariant: Tickets marked ISSUED must have corresponding PAID booking or payment
    const paidBookingIds = new Set(allPayments.filter(p => p.status === 'PAID').map(p => p.bookingId));
    const issuedWithoutPaid = allTickets.filter(t => t.status === 'ISSUED' && !paidBookingIds.has(t.bookingId));
    stats.issuedTicketsWithoutPaidPayment = issuedWithoutPaid.length;
    if (issuedWithoutPaid.length > 0) {
      findings.push({ rule: 'Issued Tickets without PAID Payment', severity: 'Blocker', count: issuedWithoutPaid.length, details: issuedWithoutPaid });
    }

    // 8. Negative or Zero Prices in Catalogs
    const invalidFlights = await prisma.flight.findMany({ where: { basePrice: { lte: 0 } }, select: { id: true, flightNumber: true, basePrice: true } });
    const invalidRooms = await prisma.room.findMany({ where: { pricePerNight: { lte: 0 } }, select: { id: true, name: true, pricePerNight: true } });
    const invalidTrips = await prisma.transportTrip.findMany({ where: { fareBDT: { lte: 0 } }, select: { id: true, routeId: true, fareBDT: true } });
    stats.invalidPriceRecords = invalidFlights.length + invalidRooms.length + invalidTrips.length;
    if (stats.invalidPriceRecords > 0) {
      findings.push({ rule: 'Negative or Zero Catalog Prices', severity: 'High', count: stats.invalidPriceRecords, details: { invalidFlights, invalidRooms, invalidTrips } });
    }

    // 9. Floating Point Paisa / Non-Integer Money
    // In JavaScript, Number.isInteger checks whether number has fractional part
    const fractionalFlights = (await prisma.flight.findMany({ select: { id: true, basePrice: true } })).filter(f => !Number.isInteger(f.basePrice));
    const fractionalRooms = (await prisma.room.findMany({ select: { id: true, pricePerNight: true } })).filter(r => !Number.isInteger(r.pricePerNight));
    const fractionalTrips = (await prisma.transportTrip.findMany({ select: { id: true, fareBDT: true } })).filter(t => !Number.isInteger(t.fareBDT));
    stats.fractionalPrices = fractionalFlights.length + fractionalRooms.length + fractionalTrips.length;
    if (stats.fractionalPrices > 0) {
      findings.push({ rule: 'Non-Integer Currency Amounts', severity: 'Medium', count: stats.fractionalPrices });
    }

    // 10. Expired Active Locks Still Held
    const now = new Date();
    const expiredLocks = await prisma.transportSeatLock.findMany({
      where: {
        expiresAt: { lt: now }
      },
      select: { id: true, tripId: true, seatNumber: true, expiresAt: true }
    });
    stats.staleActiveLocks = expiredLocks.length;
    if (expiredLocks.length > 0) {
      findings.push({ rule: 'Stale Active Locks not purged', severity: 'Low', count: expiredLocks.length, details: expiredLocks.slice(0, 5) });
    }

    // 11. Train Stoppage Sequencing and Distance Ordering
    const trainServices = await prisma.trainService.findMany({
      include: {
        stoppages: {
          orderBy: { stopSequence: 'asc' }
        }
      }
    });
    let stoppageOrderErrors = 0;
    for (const service of trainServices) {
      let lastDistance = -1;
      for (const stop of service.stoppages) {
        if (stop.distanceFromOriginKm < lastDistance) {
          stoppageOrderErrors++;
          findings.push({
            rule: 'Train Stoppage Distance Regression',
            severity: 'High',
            service: service.trainNumber,
            station: stop.stationCode,
            distance: stop.distanceFromOriginKm,
            lastDistance
          });
        }
        lastDistance = stop.distanceFromOriginKm;
      }
    }
    stats.stoppageOrderErrors = stoppageOrderErrors;

    console.log('--- INTEGRITY AUDIT RESULTS ---');
    console.log('Total Rooms:', stats.totalRooms, '| Orphans:', stats.orphanRooms);
    console.log('Total Seats:', stats.totalTransportSeats, '| Orphans:', stats.orphanSeats);
    console.log('Total Passengers:', stats.totalPassengers, '| Orphans:', stats.orphanPassengers);
    console.log('Total Payments:', stats.totalPayments, '| Orphans:', stats.orphanPayments);
    console.log('Total Tickets:', stats.totalTickets, '| Orphans:', stats.orphanTickets);
    console.log('Unverified Paid Payments:', stats.unverifiedPaidPayments);
    console.log('Issued Tickets Without Payment:', stats.issuedTicketsWithoutPaidPayment);
    console.log('Invalid Catalog Prices:', stats.invalidPriceRecords);
    console.log('Stale Active Locks:', stats.staleActiveLocks);
    console.log('Train Stoppage Sequence Errors:', stats.stoppageOrderErrors);

    const reportMd = `# Horizon Voyages — Database Integrity Audit Report

**Audit Executed:** November 2026  
**Target Database:** SQLite \`prisma/dev.db\`  
**Status:** \${findings.length === 0 ? 'CLEAN & COMPLIANT' : 'ISSUES DETECTED'}  

---

## 1. Summary Metrics

| Invariant / Check | Total Evaluated | Violations Found | Status |
|---|---|---|---|
| Orphan Rooms | \${stats.totalRooms} | \${stats.orphanRooms} | \${stats.orphanRooms === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Transport Seats | \${stats.totalTransportSeats} | \${stats.orphanSeats} | \${stats.orphanSeats === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Passengers | \${stats.totalPassengers} | \${stats.orphanPassengers} | \${stats.orphanPassengers === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Payments | \${stats.totalPayments} | \${stats.orphanPayments} | \${stats.orphanPayments === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Tickets | \${stats.totalTickets} | \${stats.orphanTickets} | \${stats.orphanTickets === 0 ? '✅ PASS' : '❌ FAIL'} |
| PAID Payments with Gateway Reference | \${stats.totalPayments} | \${stats.unverifiedPaidPayments} | \${stats.unverifiedPaidPayments === 0 ? '✅ PASS' : '❌ FAIL'} |
| Issued Tickets with Valid Paid Payment | \${stats.totalTickets} | \${stats.issuedTicketsWithoutPaidPayment} | \${stats.issuedTicketsWithoutPaidPayment === 0 ? '✅ PASS' : '❌ FAIL'} |
| Catalog Prices > 0 | - | \${stats.invalidPriceRecords} | \${stats.invalidPriceRecords === 0 ? '✅ PASS' : '❌ FAIL'} |
| Stale Active Locks Held | - | \${stats.staleActiveLocks} | \${stats.staleActiveLocks === 0 ? '✅ PASS' : '⚠️ WARN (Requires cleanup job)'} |
| Train Stoppage Distance Ordering | - | \${stats.stoppageOrderErrors} | \${stats.stoppageOrderErrors === 0 ? '✅ PASS' : '❌ FAIL'} |

---

## 2. Detailed Findings Register

\${findings.length === 0 ? 'No integrity violations or orphan anomalies detected in the database.' : JSON.stringify(findings, null, 2)}
`;

    fs.writeFileSync(path.join(__dirname, '../docs/final-audit/DB_INTEGRITY_REPORT.md'), reportMd);
    console.log('\nIntegrity report written to docs/final-audit/DB_INTEGRITY_REPORT.md');

    return { stats, findings };
  } finally {
    await prisma.$disconnect();
  }
}

runIntegrityAudit().catch(err => {
  console.error('Integrity audit failed:', err);
  process.exit(1);
});
