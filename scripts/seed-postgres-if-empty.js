const fs = require('fs');
const os = require('os');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

function toCamel(name) {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

function normalizeRowTypes(rows, dateCols, bigIntCols) {
  if ((!dateCols || dateCols.length === 0) && (!bigIntCols || bigIntCols.length === 0)) {
    return rows;
  }
  return rows.map((row) => {
    const copy = { ...row };
    for (const col of dateCols || []) {
      if (copy[col] !== null && copy[col] !== undefined) {
        copy[col] = new Date(copy[col]);
      }
    }
    for (const col of bigIntCols || []) {
      if (copy[col] !== null && copy[col] !== undefined) {
        copy[col] = BigInt(copy[col]);
      }
    }
    return copy;
  });
}

async function main() {
  const snapshotPath = path.join(os.tmpdir(), 'horizon-sqlite-snapshot.json');
  if (!fs.existsSync(snapshotPath)) {
    throw new Error(`Snapshot file missing at ${snapshotPath}`);
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl || !/^postgres(ql)?:\/\//i.test(dbUrl)) {
    throw new Error('PostgreSQL DATABASE_URL is required for seed-postgres-if-empty');
  }

  const prisma = new PrismaClient({
    datasourceUrl: dbUrl,
  });

  try {
    const [existingUsers, existingTrains] = await Promise.all([
      prisma.user.count(),
      prisma.trainService.count(),
    ]);

    const { order, dateFields, bigIntFields, data } = JSON.parse(
      fs.readFileSync(snapshotPath, 'utf8')
    );

    if (existingUsers > 0 && existingTrains > 0) {
      // Preserve existing users & bookings while syncing any newly added curated Packages
      const pkgRows = normalizeRowTypes(
        data.Package || [],
        dateFields?.Package,
        bigIntFields?.Package
      );
      if (pkgRows.length > 0) {
        const res = await prisma.package.createMany({
          data: pkgRows,
          skipDuplicates: true,
        });
        console.log(
          `[Postgres Seed] Already initialized (${existingUsers} users, ${existingTrains} trains). Synced ${res.count} new curated tour package(s).`
        );
      } else {
        console.log(
          `[Postgres Seed] Already initialized (${existingUsers} users, ${existingTrains} trains). Preserving existing accounts & bookings.`
        );
      }
      return;
    }

    let insertedTables = 0;
    let insertedRows = 0;

    for (const modelName of order) {
      const rawRows = data[modelName];
      if (!Array.isArray(rawRows) || rawRows.length === 0) continue;

      const delegate = prisma[toCamel(modelName)];
      if (!delegate || typeof delegate.createMany !== 'function') continue;

      const rows = normalizeRowTypes(
        rawRows,
        dateFields?.[modelName],
        bigIntFields?.[modelName]
      );
      const chunkSize = 500;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        await delegate.createMany({
          data: chunk,
          skipDuplicates: true,
        });
      }
      insertedTables++;
      insertedRows += rows.length;
    }

    console.log(
      `[Postgres Seed] Successfully migrated ${insertedRows} rows across ${insertedTables} tables into PostgreSQL.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[Postgres Seed] Error:', err);
  process.exit(1);
});
