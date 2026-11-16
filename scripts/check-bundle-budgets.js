/**
 * CI Performance Budget Checker for Horizon Voyages
 * Enforces max 170 KB gzipped JS for initial load on core routes:
 * Home, Flights, Hotels, Bus/Launch, Booking
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BUDGET_KB = 170; // 170 KB gzipped per route budget
const TARGET_ROUTES = [
  '/',
  '/flights',
  '/hotels',
  '/bus',
  '/launch',
  '/train',
  '/train/[number]',
  '/bus-launch',
  '/booking',
  '/hotels/[slug]',
];

function getGzipSize(filePath) {
  if (!fs.existsSync(filePath)) return 0;
  const buffer = fs.readFileSync(filePath);
  return zlib.gzipSync(buffer).length;
}

function checkBudgets() {
  const dotNext = path.join(__dirname, '..', '.next');
  const appBuildManifestPath = path.join(dotNext, 'app-build-manifest.json');
  const buildManifestPath = path.join(dotNext, 'build-manifest.json');

  if (!fs.existsSync(appBuildManifestPath)) {
    console.error('Error: .next build artifacts not found. Please run "npm run build" first.');
    process.exit(1);
  }

  const appManifest = JSON.parse(fs.readFileSync(appBuildManifestPath, 'utf8'));
  const buildManifest = fs.existsSync(buildManifestPath)
    ? JSON.parse(fs.readFileSync(buildManifestPath, 'utf8'))
    : { rootMainFiles: [] };

  console.log('\n=== Horizon Voyages CI Bundle Budget Enforcement ===');
  console.log(`Maximum Budget: ${BUDGET_KB} KB gzipped per route\n`);

  let anyFailed = false;
  const results = [];

  for (const [routeKey, files] of Object.entries(appManifest.pages)) {
    // Check if route matches target routes
    const isTarget = TARGET_ROUTES.some(
      (target) =>
        routeKey === target ||
        routeKey === `${target}/page` ||
        routeKey.replace('/page', '') === target
    );

    if (!isTarget) continue;

    // Combine route chunks with shared main chunks
    const allFiles = new Set([...(buildManifest.rootMainFiles || []), ...files]);
    let totalBytes = 0;
    let totalGzipBytes = 0;

    for (const file of allFiles) {
      if (file.endsWith('.js')) {
        const filePath = path.join(dotNext, file);
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath);
          totalBytes += content.length;
          totalGzipBytes += zlib.gzipSync(content).length;
        }
      }
    }

    const sizeKb = (totalGzipBytes / 1024).toFixed(1);
    const uncompressedKb = (totalBytes / 1024).toFixed(1);
    const passed = totalGzipBytes <= BUDGET_KB * 1024;

    if (!passed) anyFailed = true;

    results.push({
      route: routeKey.replace('/page', '') || '/',
      gzipKb: parseFloat(sizeKb),
      rawKb: parseFloat(uncompressedKb),
      budgetKb: BUDGET_KB,
      passed,
    });
  }

  // Print summary table
  console.log('| Route | Gzipped Size | Budget | Raw Size | Status |');
  console.log('| :--- | :--- | :--- | :--- | :--- |');
  for (const r of results) {
    const status = r.passed ? '✅ PASS' : '❌ FAIL (OVER BUDGET)';
    console.log(`| ${r.route} | ${r.gzipKb} KB | ${r.budgetKb} KB | ${r.rawKb} KB | ${status} |`);
  }

  console.log('\n====================================================\n');

  if (anyFailed) {
    console.error('❌ CI Budget Failure: One or more routes exceed the 170 KB gzipped budget!');
    process.exit(1);
  } else {
    console.log('✅ All routes successfully satisfy the 170 KB gzipped performance budget!');
    process.exit(0);
  }
}

checkBudgets();
