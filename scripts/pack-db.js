const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const dbPath = path.join(__dirname, '..', 'prisma', 'dev.db');
const bundlePath = path.join(__dirname, '..', 'lib', 'dbBundle.ts');

console.log('Reading database from:', dbPath);
const dbBuffer = fs.readFileSync(dbPath);
console.log('Original DB size:', (dbBuffer.length / (1024 * 1024)).toFixed(2), 'MB');

const compressed = zlib.gzipSync(dbBuffer);
console.log('Compressed GZIP size:', (compressed.length / 1024).toFixed(2), 'KB');

const base64Str = compressed.toString('base64');
const tsContent = `// Auto-generated compressed database template for zero-config serverless deployment
export const GZIPPED_DEV_DB_BASE64 = "${base64Str}";
`;

fs.writeFileSync(bundlePath, tsContent, 'utf8');
console.log('Successfully written lib/dbBundle.ts! Bundle file size:', (tsContent.length / 1024).toFixed(2), 'KB');
