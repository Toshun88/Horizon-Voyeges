import { PrismaClient } from '@prisma/client';
import { GZIPPED_DEV_DB_BASE64 } from './dbBundle';

/**
 * Serverless SQLite Database Initializer
 *
 * In serverless environments (AWS Lambda / Netlify Functions), the container filesystem
 * at `/var/task` is strictly READ-ONLY. SQLite cannot open a database file with read-write
 * permissions or create write-ahead/rollback journals in a read-only directory (giving SQLite Error code 14).
 *
 * To solve this permanently:
 * 1. If running in a serverless environment (Netlify, AWS Lambda, Vercel), we ensure
 *    the database exists in the writable OS temp directory (`/tmp/horizon_dev.db`).
 * 2. If it does not exist in `/tmp`, we instantly decompress the embedded pre-seeded
 *    database template (`GZIPPED_DEV_DB_BASE64`) into `/tmp/horizon_dev.db`.
 * 3. We initialize PrismaClient targeting the writable absolute path `file:/tmp/horizon_dev.db`.
 * 4. In local development (Windows / macOS / Linux), it points directly to the absolute path of `prisma/dev.db`.
 */
function resolveDatabaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '';
  }

  // If an external connection string (Postgres, MySQL, Turso) is specified, use it directly
  const explicitUrl = process.env.DATABASE_URL;
  if (explicitUrl && !explicitUrl.startsWith('file:') && !explicitUrl.includes('.db')) {
    return explicitUrl;
  }

  // Safely dynamic-require Node modules so Next.js webpack never tries to bundle them on the client
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const req = typeof __non_webpack_require__ !== 'undefined' ? __non_webpack_require__ : eval('require');
  const fs = req('fs');
  const path = req('path');
  const os = req('os');
  const zlib = req('zlib');

  const isServerless = Boolean(
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    process.env.VERCEL ||
    (process.env.NODE_ENV === 'production' && !process.platform.startsWith('win'))
  );

  if (isServerless) {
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

declare const __non_webpack_require__: NodeRequire | undefined;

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
