# Horizon Voyages — Database Integrity Audit Report

**Audit Executed:** November 2026  
**Target Database:** SQLite `prisma/dev.db`  
**Status:** ${findings.length === 0 ? 'CLEAN & COMPLIANT' : 'ISSUES DETECTED'}  

---

## 1. Summary Metrics

| Invariant / Check | Total Evaluated | Violations Found | Status |
|---|---|---|---|
| Orphan Rooms | ${stats.totalRooms} | ${stats.orphanRooms} | ${stats.orphanRooms === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Transport Seats | ${stats.totalTransportSeats} | ${stats.orphanSeats} | ${stats.orphanSeats === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Passengers | ${stats.totalPassengers} | ${stats.orphanPassengers} | ${stats.orphanPassengers === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Payments | ${stats.totalPayments} | ${stats.orphanPayments} | ${stats.orphanPayments === 0 ? '✅ PASS' : '❌ FAIL'} |
| Orphan Tickets | ${stats.totalTickets} | ${stats.orphanTickets} | ${stats.orphanTickets === 0 ? '✅ PASS' : '❌ FAIL'} |
| PAID Payments with Gateway Reference | ${stats.totalPayments} | ${stats.unverifiedPaidPayments} | ${stats.unverifiedPaidPayments === 0 ? '✅ PASS' : '❌ FAIL'} |
| Issued Tickets with Valid Paid Payment | ${stats.totalTickets} | ${stats.issuedTicketsWithoutPaidPayment} | ${stats.issuedTicketsWithoutPaidPayment === 0 ? '✅ PASS' : '❌ FAIL'} |
| Catalog Prices > 0 | - | ${stats.invalidPriceRecords} | ${stats.invalidPriceRecords === 0 ? '✅ PASS' : '❌ FAIL'} |
| Stale Active Locks Held | - | ${stats.staleActiveLocks} | ${stats.staleActiveLocks === 0 ? '✅ PASS' : '⚠️ WARN (Requires cleanup job)'} |
| Train Stoppage Distance Ordering | - | ${stats.stoppageOrderErrors} | ${stats.stoppageOrderErrors === 0 ? '✅ PASS' : '❌ FAIL'} |

---

## 2. Detailed Findings Register

${findings.length === 0 ? 'No integrity violations or orphan anomalies detected in the database.' : JSON.stringify(findings, null, 2)}
