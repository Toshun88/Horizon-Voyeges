/**
 * Performance Measurement Script for Horizon Voyages
 * Measures TTFB, response time, payload size, and evaluates route bundles.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROUTES = [
  { name: 'Home', path: '/' },
  { name: 'Flight Results', path: '/flights?from=DAC&to=CXB&departureDate=2026-11-20' },
  { name: 'Hotel Results', path: '/hotels?destination=Cox%27s+Bazar' },
  { name: 'Hotel Detail', path: '/hotels/sayeman-beach-resort' },
  { name: 'Checkout', path: '/booking' },
  { name: 'Blog', path: '/blog' },
  { name: 'API - Airport Search', path: '/api/airports/search?q=Cox' },
  { name: 'API - Currency Rates', path: '/api/currency/rates' },
  { name: 'API - Reference Data', path: '/api/reference' },
];

function measureRoute(routePath) {
  return new Promise((resolve, reject) => {
    const startTime = process.hrtime.bigint();
    let ttfb = 0;

    const req = http.get(`http://localhost:3000${routePath}`, (res) => {
      ttfb = Number(process.hrtime.bigint() - startTime) / 1e6; // ms
      let bytes = 0;

      res.on('data', (chunk) => {
        bytes += chunk.length;
      });

      res.on('end', () => {
        const totalDuration = Number(process.hrtime.bigint() - startTime) / 1e6;
        resolve({
          statusCode: res.statusCode,
          ttfbMs: Math.round(ttfb * 10) / 10,
          totalDurationMs: Math.round(totalDuration * 10) / 10,
          bytes,
        });
      });
    });

    req.on('error', (err) => reject(err));
  });
}

async function runMeasurements() {
  console.log('Measuring routes on http://localhost:3000 ...\n');
  const results = [];

  for (const r of ROUTES) {
    // Warm up
    try {
      await measureRoute(r.path);
    } catch {}

    // 3 runs average
    let totalTtfb = 0;
    let totalDuration = 0;
    let bytes = 0;
    let statusCode = 200;

    for (let i = 0; i < 3; i++) {
      const res = await measureRoute(r.path);
      totalTtfb += res.ttfbMs;
      totalDuration += res.totalDurationMs;
      bytes = res.bytes;
      statusCode = res.statusCode;
    }

    const avg = {
      name: r.name,
      path: r.path,
      statusCode,
      avgTtfbMs: Math.round((totalTtfb / 3) * 10) / 10,
      avgDurationMs: Math.round((totalDuration / 3) * 10) / 10,
      payloadBytes: bytes,
      payloadKb: Math.round((bytes / 1024) * 10) / 10,
    };
    results.push(avg);
    console.log(
      `✓ ${avg.name.padEnd(22)} | Status: ${avg.statusCode} | TTFB: ${avg.avgTtfbMs}ms | Total: ${avg.avgDurationMs}ms | Size: ${avg.payloadKb} KB`
    );
  }

  return results;
}

runMeasurements();
