const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function isPgUrl(val) {
  return typeof val === 'string' && /^postgres(ql)?:\/\//i.test(val.trim());
}

function run(cmd, extraEnv = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

function main() {
  const directPgUrl = [
    process.env.DIRECT_URL,
    process.env.DATABASE1_DATABASE_URL,
    process.env.DATABASE1_POSTGRES_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL,
  ].find(isPgUrl);

  const pooledPgUrl = [
    process.env.DATABASE_URL_POOLED,
    process.env.DATABASE1_DATABASE_URL_POOLED,
    directPgUrl,
  ].find(isPgUrl);

  if (!directPgUrl) {
    console.log('[Vercel Build] No PostgreSQL URL detected — running standard Prisma generate & Next.js build...');
    run('npx prisma generate');
    run('npx next build');
    return;
  }

  console.log('[Vercel Build] PostgreSQL database detected. Preparing schema, initial data migration, and Next.js build...');

  // 1. Export pre-seeded SQLite data snapshot using current SQLite schema & client
  run('npx prisma generate');
  run('node scripts/export-sqlite-snapshot.js');

  // 2. Switch Prisma schema provider to postgresql for Vercel Serverless
  const schemaPath = path.resolve(process.cwd(), 'prisma', 'schema.prisma');
  const originalSchema = fs.readFileSync(schemaPath, 'utf8');
  const pgSchema = originalSchema.replace(
    /provider\s*=\s*"sqlite"/,
    'provider = "postgresql"'
  );
  fs.writeFileSync(schemaPath, pgSchema, 'utf8');

  // 3. Generate PostgreSQL Prisma Client, sync schema tables, and seed if empty
  run('npx prisma generate');
  run('npx prisma db push --skip-generate --accept-data-loss', {
    DATABASE_URL: directPgUrl,
  });
  run('node scripts/seed-postgres-if-empty.js', {
    DATABASE_URL: directPgUrl,
  });

  // 4. Build Next.js production bundle with pooled runtime DATABASE_URL
  run('npx next build', {
    DATABASE_URL: pooledPgUrl || directPgUrl,
  });
}

main();
