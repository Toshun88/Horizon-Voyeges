import fs from 'fs';
import path from 'path';
import os from 'os';
import zlib from 'zlib';
import { PrismaClient } from '@prisma/client';

/**
 * Serverless SQLite Database Initializer
 *
 * In serverless environments (AWS Lambda / Netlify Functions), the container filesystem
 * at `/var/task` is strictly READ-ONLY. SQLite cannot open a database file with read-write
 * permissions or create write-ahead/rollback journals in a read-only directory (giving SQLite Error code 14).
 *
 * To solve this permanently:
 * 1. In production serverless environments (Netlify, AWS Lambda, Vercel), we lazily load
 *    `./dbBundle` only when needed so local `next dev` never compiles/bundles the 700KB+ base64 file.
 * 2. If `/tmp/horizon_dev.db` does not exist, we decompress the embedded pre-seeded database into `/tmp`.
 * 3. In local development (Windows / macOS / Linux), it points directly to `prisma/dev.db`.
 */
function resolveDatabaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '';
  }

  // 1. Prefer managed PostgreSQL / pooled connection strings (e.g., Prisma Postgres / Neon on Vercel)
  const isPostgresUrl = (val: string | undefined): val is string =>
    Boolean(val && /^postgres(ql)?:\/\//i.test(val.trim()));

  const postgresCandidates = [
    process.env.DATABASE_URL_POOLED,
    process.env.DATABASE1_DATABASE_URL_POOLED,
    process.env.POSTGRES_URL,
    process.env.DATABASE1_POSTGRES_URL,
    process.env.DATABASE1_DATABASE_URL,
    process.env.DATABASE_URL,
  ];
  const resolvedPostgresUrl = postgresCandidates.find(isPostgresUrl);
  if (resolvedPostgresUrl) {
    process.env.DATABASE_URL = resolvedPostgresUrl;
    return resolvedPostgresUrl;
  }

  // 2. If another external non-SQLite connection string (MySQL, Turso, etc.) is specified, use it directly
  const explicitUrl = process.env.DATABASE_URL;
  if (explicitUrl && !explicitUrl.startsWith('file:') && !explicitUrl.includes('.db')) {
    return explicitUrl;
  }

  const isServerless = Boolean(
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    process.env.VERCEL ||
    (process.env.NODE_ENV === 'production' && !process.platform.startsWith('win'))
  );

  // Dead-code eliminated in `next dev` so 708KB lib/dbBundle.ts is NEVER compiled during local dev
  if (process.env.NODE_ENV === 'production' && isServerless) {
    const tmpDir = os.tmpdir();
    try {
      fs.mkdirSync(tmpDir, { recursive: true });
    } catch {
      // directory already exists
    }
    const targetDbPath = path.join(tmpDir, 'horizon_dev.db');

    // If target DB doesn't exist or is empty in tmp, initialize from embedded compressed bundle
    if (!fs.existsSync(targetDbPath) || fs.statSync(targetDbPath).size === 0) {
      try {
        console.log(`[Database] Initializing serverless SQLite database in ${targetDbPath}...`);
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { GZIPPED_DEV_DB_BASE64 } = require('./dbBundle') as { GZIPPED_DEV_DB_BASE64: string };
        const decompressed = zlib.gunzipSync(Buffer.from(GZIPPED_DEV_DB_BASE64, 'base64'));
        fs.writeFileSync(targetDbPath, decompressed);
        try {
          fs.chmodSync(targetDbPath, 0o666);
        } catch {
          // ignore chmod errors on platforms where unsupported
        }
        console.log(`[Database] Successfully initialized database (${decompressed.length} bytes) at ${targetDbPath}`);
      } catch (err) {
        console.error('[Database] Failed to unpack embedded database bundle:', err);
      }
    }

    if (fs.existsSync(targetDbPath)) {
      const resolvedUrl = `file:${targetDbPath}`;
      process.env.DATABASE_URL = resolvedUrl;
      return resolvedUrl;
    }
  }

  // Local development fallback
  const localCandidates = [
    path.resolve(process.cwd(), 'prisma', 'dev.db'),
    path.resolve(process.cwd(), 'dev.db'),
    path.join(__dirname, '..', 'prisma', 'dev.db'),
  ];

  for (const candidate of localCandidates) {
    if (fs.existsSync(candidate)) {
      const resolvedUrl = `file:${candidate}`;
      process.env.DATABASE_URL = resolvedUrl;
      return resolvedUrl;
    }
  }

  return process.env.DATABASE_URL || 'file:./prisma/dev.db';
}

const activeDatasourceUrl = resolveDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: activeDatasourceUrl,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
