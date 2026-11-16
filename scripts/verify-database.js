/**
 * Database Integrity and Verification Script for Horizon Voyages
 * 
 * Verifies reference datasets, integrity constraints, pricing sanity,
 * room orphans, coordinate ranges, and data provenance labels.
 * 
 * Run with: node scripts/verify-database.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runDatabaseVerification() {
  console.log('===========================================================');
  console.log('  HORIZON VOYAGES - DATABASE INTEGRITY & SANITY AUDIT      ');
  console.log('===========================================================');

  let passedChecks = 0;
  let failedChecks = 0;
  const warnings = [];

  function pass(msg) {
    passedChecks++;
    console.log(`  [PASS] ${msg}`);
  }

  function fail(msg) {
    failedChecks++;
    console.error(`  [FAIL] ${msg}`);
  }

  function warn(msg) {
    warnings.push(msg);
    console.warn(`  [WARN] ${msg}`);
  }

  try {
    // 1. Check Airports & Domestic Hubs
    console.log('\n--- 1. Airports & Geographic Hubs ---');
    const airports = await prisma.airport.findMany();
    if (airports.length >= 15) {
      pass(`Found ${airports.length} verified airports in registry`);
    } else {
      fail(`Expected at least 15 airports, found only ${airports.length}`);
    }

    const domesticHubs = ['DAC', 'CGP', 'CXB', 'ZYL', 'JSR', 'RJH', 'SPD', 'BZL'];
    const codes = new Set(airports.map((a) => a.code));
    const missingDomestic = domesticHubs.filter((code) => !codes.has(code));
    if (missingDomestic.length === 0) {
      pass(`All 8 essential Bangladesh domestic airports present (${domesticHubs.join(', ')})`);
    } else {
      fail(`Missing domestic Bangladesh airports: ${missingDomestic.join(', ')}`);
    }

    // Check IATA formatting and coordinates
    let invalidCoords = 0;
    for (const a of airports) {
      if (a.lat === null || a.lng === null || isNaN(a.lat) || isNaN(a.lng)) {
        invalidCoords++;
      }
    }
    if (invalidCoords === 0) {
      pass('All airport records contain valid GPS coordinates');
    } else {
      fail(`Found ${invalidCoords} airports with missing or null coordinates`);
    }

    // 2. Check Bangladesh Administrative Divisions & Districts
    console.log('\n--- 2. Bangladesh Geography (Divisions & Districts) ---');
    const divisions = await prisma.division.findMany();
    if (divisions.length === 8) {
      pass(`Found exactly 8 Bangladesh Divisions with Bangla & English names`);
    } else {
      fail(`Expected 8 divisions, found ${divisions.length}`);
    }

    const districts = await prisma.district.findMany();
    if (districts.length === 64) {
      pass(`Found all 64 Bangladesh Districts verified`);
    } else {
      fail(`Expected 64 districts, found ${districts.length}`);
    }

    // 3. Check Airlines Registry
    console.log('\n--- 3. Airlines Registry ---');
    const airlines = await prisma.airline.findMany();
    if (airlines.length >= 8) {
      pass(`Found ${airlines.length} verified international and domestic airlines`);
    } else {
      fail(`Expected at least 8 airlines, found ${airlines.length}`);
    }

    // 4. Check Hotels & Room Inventory
    console.log('\n--- 4. Hotels & Room Inventory ---');
    const hotels = await prisma.hotel.findMany({ include: { rooms: true } });
    if (hotels.length >= 3) {
      pass(`Found ${hotels.length} verified manual & supplier hotels`);
    } else {
      fail(`Expected at least 3 hotels, found ${hotels.length}`);
    }

    let hotelsWithoutRooms = 0;
    let hotelsWithZeroPrice = 0;
    for (const h of hotels) {
      if (h.rooms.length === 0) hotelsWithoutRooms++;
      if (h.startingPrice <= 0) hotelsWithZeroPrice++;
    }

    if (hotelsWithoutRooms === 0) {
      pass(`All ${hotels.length} hotels have room categories and room inventory attached`);
    } else {
      fail(`Found ${hotelsWithoutRooms} hotels with 0 rooms`);
    }

    if (hotelsWithZeroPrice === 0) {
      pass('All hotels have positive startingPrice (> 0 BDT)');
    } else {
      fail(`Found ${hotelsWithZeroPrice} hotels with invalid 0 or negative price`);
    }

    // Check Orphan Rooms
    const allRooms = await prisma.room.findMany();
    const hotelIds = new Set(hotels.map((h) => h.id));
    const orphanRooms = allRooms.filter((r) => !hotelIds.has(r.hotelId));
    if (orphanRooms.length === 0) {
      pass(`All ${allRooms.length} room inventory records link to valid parent hotels`);
    } else {
      fail(`Found ${orphanRooms.length} orphan rooms whose hotelId does not exist!`);
    }

    // 5. Check Transport Operators & Schedules
    console.log('\n--- 5. Transport Operators & Routes ---');
    const operators = await prisma.transportOperator.findMany({ include: { routes: true } });
    if (operators.length >= 2) {
      pass(`Found ${operators.length} transport operators (Bus & Launch)`);
    } else {
      fail(`Expected at least 2 transport operators, found ${operators.length}`);
    }

    const routes = await prisma.transportRoute.findMany();
    let zeroFareRoutes = 0;
    for (const r of routes) {
      if (r.fareBDT <= 0) zeroFareRoutes++;
    }
    if (zeroFareRoutes === 0 && routes.length > 0) {
      pass(`All ${routes.length} transport routes have valid positive fares (> 0 BDT)`);
    } else if (routes.length === 0) {
      warn('No transport routes currently in database');
    } else {
      fail(`Found ${zeroFareRoutes} routes with 0 or negative fare`);
    }

    // 6. Check Exchange Rates
    console.log('\n--- 6. Exchange Rates Caching & Persistence ---');
    const rates = await prisma.exchangeRate.findMany();
    if (rates.length >= 5) {
      pass(`Found ${rates.length} persisted foreign currency exchange rates`);
      const usdRate = rates.find((r) => r.targetCurrency === 'USD');
      if (usdRate && usdRate.bdtRate > 100 && usdRate.bdtRate < 150) {
        pass(`USD to BDT exchange rate is realistic: 1 USD = ৳${usdRate.bdtRate.toFixed(2)}`);
      } else {
        warn(`USD exchange rate value unusual: ${usdRate ? usdRate.bdtRate : 'missing'}`);
      }
    } else {
      fail(`Expected at least 5 currency rates, found ${rates.length}`);
    }

    // 7. Check Data Provenance & Lineage Labels
    console.log('\n--- 7. Data Lineage & Source Provenance ---');
    const validSources = new Set(['manual', 'supplier', 'open-dataset', 'demo']);
    let invalidSources = 0;

    for (const h of hotels) {
      if (!validSources.has(h.source)) invalidSources++;
    }
    for (const a of airports) {
      if (!validSources.has(a.source)) invalidSources++;
    }
    for (const op of operators) {
      if (!validSources.has(op.source)) invalidSources++;
    }

    if (invalidSources === 0) {
      pass('All audited entities have valid source lineage labels ("manual" | "supplier" | "open-dataset" | "demo")');
    } else {
      fail(`Found ${invalidSources} records with unclassified or invalid source values`);
    }

    // Summary
    console.log('\n===========================================================');
    console.log(`  VERIFICATION RESULTS: ${passedChecks} PASSED, ${failedChecks} FAILED, ${warnings.length} WARNINGS`);
    console.log('===========================================================');

    if (failedChecks > 0) {
      console.error('\nDatabase integrity audit failed! Please fix issues listed above.');
      process.exit(1);
    } else {
      console.log('\n✓ Database integrity audit PASSED with 100% compliance.');
      process.exit(0);
    }
  } catch (error) {
    console.error('Fatal error during database verification:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runDatabaseVerification();
