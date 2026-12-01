const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { Prisma, PrismaClient } = require('@prisma/client');

function toCamel(name) {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

function getTopologicalModelOrder(models) {
  const modelNames = new Set(models.map((m) => m.name));
  const deps = new Map();
  for (const m of models) {
    const reqDeps = new Set();
    for (const f of m.fields) {
      if (f.kind === 'object' && f.relationFromFields && f.relationFromFields.length > 0) {
        if (f.type !== m.name && modelNames.has(f.type)) {
          reqDeps.add(f.type);
        }
      }
    }
    deps.set(m.name, reqDeps);
  }

  const visited = new Set();
  const visiting = new Set();
  const ordered = [];

  function visit(name) {
    if (visited.has(name)) return;
    if (visiting.has(name)) return;
    visiting.add(name);
    for (const dep of deps.get(name) || []) {
      visit(dep);
    }
    visiting.delete(name);
    visited.add(name);
    ordered.push(name);
  }

  for (const name of modelNames) {
    visit(name);
  }
  return ordered;
}

async function main() {
  let dbPath = path.resolve(process.cwd(), 'prisma', 'dev.db');
  if (!fs.existsSync(dbPath)) {
    const bundlePath = path.resolve(process.cwd(), 'lib', 'dbBundle.ts');
    const raw = fs.readFileSync(bundlePath, 'utf8');
    const match = raw.match(/GZIPPED_DEV_DB_BASE64\s*=\s*"([^"]+)"/);
    if (!match) {
      throw new Error('Neither prisma/dev.db nor lib/dbBundle.ts contains a database snapshot.');
    }
    dbPath = path.join(os.tmpdir(), 'horizon_source_export.db');
    fs.writeFileSync(dbPath, zlib.gunzipSync(Buffer.from(match[1], 'base64')));
  }

  const sqlite = new PrismaClient({
    datasourceUrl: `file:${dbPath}`,
  });

  try {
    const models = Prisma.dmmf.datamodel.models;
    const order = getTopologicalModelOrder(models);
    const dateFields = {};
    const bigIntFields = {};
    const data = {};

    for (const m of models) {
      dateFields[m.name] = m.fields
        .filter((f) => f.type === 'DateTime')
        .map((f) => f.name);
      bigIntFields[m.name] = m.fields
        .filter((f) => f.type === 'BigInt')
        .map((f) => f.name);
    }

    let totalRows = 0;
    for (const modelName of order) {
      const delegate = sqlite[toCamel(modelName)];
      if (!delegate || typeof delegate.findMany !== 'function') continue;
      const rows = await delegate.findMany();
      if (rows.length > 0) {
        data[modelName] = rows;
        totalRows += rows.length;
      }
    }

    const outPath = path.join(os.tmpdir(), 'horizon-sqlite-snapshot.json');
    fs.writeFileSync(
      outPath,
      JSON.stringify({ order, dateFields, bigIntFields, data }, (_, v) =>
        typeof v === 'bigint' ? v.toString() : v
      ),
      'utf8'
    );
    console.log(`[Export] Exported ${totalRows} rows across ${Object.keys(data).length} tables to ${outPath}`);
  } finally {
    await sqlite.$disconnect();
  }
}

main().catch((err) => {
  console.error('[Export] Error:', err);
  process.exit(1);
});
