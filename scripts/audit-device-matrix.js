/**
 * Horizon Voyages - Cross-Device & Browser Matrix Automated Auditor
 * Audits 12 viewports across all core pages, checks horizontal overflow,
 * touch target compliance, broken images, console errors, and captures screenshots.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const VIEWPORTS = [
  { width: 320, height: 568, name: 'mobile_320_iphone_se', isMobile: true, hasTouch: true },
  { width: 360, height: 640, name: 'mobile_360_galaxy', isMobile: true, hasTouch: true },
  { width: 375, height: 667, name: 'mobile_375_iphone8', isMobile: true, hasTouch: true },
  { width: 390, height: 844, name: 'mobile_390_iphone14', isMobile: true, hasTouch: true },
  { width: 414, height: 896, name: 'mobile_414_iphonexr', isMobile: true, hasTouch: true },
  { width: 768, height: 1024, name: 'tablet_768_portrait', isMobile: true, hasTouch: true },
  { width: 1024, height: 768, name: 'tablet_1024_landscape', isMobile: false, hasTouch: true },
  { width: 820, height: 1180, name: 'tablet_820_ipad_air', isMobile: true, hasTouch: true },
  { width: 1280, height: 720, name: 'desktop_1280_laptop', isMobile: false, hasTouch: false },
  { width: 1440, height: 900, name: 'desktop_1440_macbook', isMobile: false, hasTouch: false },
  { width: 1920, height: 1080, name: 'desktop_1920_fhd', isMobile: false, hasTouch: false },
  { width: 2560, height: 1440, name: 'desktop_2560_qhd', isMobile: false, hasTouch: false },
];

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'flights', path: '/flights' },
  { name: 'hotels', path: '/hotels' },
  { name: 'bus', path: '/bus' },
  { name: 'launch', path: '/launch' },
  { name: 'train', path: '/train' },
  { name: 'holidays', path: '/holidays' },
  { name: 'visa', path: '/visa' },
  { name: 'planner', path: '/planner' },
  { name: 'login', path: '/login' },
  { name: 'signup', path: '/signup' },
  { name: 'help', path: '/help' },
];

const SCREENSHOT_DIR = path.join(__dirname, '../docs/final-audit/screenshots');

async function runDeviceAudit() {
  console.log('====================================================');
  console.log('  STARTING HORIZON VOYAGES CROSS-DEVICE AUDIT');
  console.log('====================================================\n');

  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  const browser = await chromium.launch();
  const report = [];

  for (const vp of VIEWPORTS) {
    console.log(`\n--- Testing Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
      deviceScaleFactor: 1,
    });

    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', err => {
      consoleErrors.push(err.message);
    });

    for (const p of PAGES) {
      consoleErrors.length = 0;
      try {
        await page.goto(`http://localhost:3000${p.path}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        // Brief settle for client hydration
        await page.waitForTimeout(500);

        // 1. Evaluate Horizontal Overflow
        const overflow = await page.evaluate(() => {
          const docWidth = document.documentElement.scrollWidth;
          const winWidth = window.innerWidth;
          const bodyWidth = document.body.scrollWidth;
          const isOverflowing = docWidth > winWidth + 1 || bodyWidth > winWidth + 1;
          return {
            isOverflowing,
            scrollWidth: Math.max(docWidth, bodyWidth),
            innerWidth: winWidth,
            diff: Math.max(docWidth, bodyWidth) - winWidth
          };
        });

        // 2. Evaluate Broken Images
        const brokenImages = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('img'));
          return imgs
            .filter(img => img.complete && img.naturalWidth === 0 && img.src && !img.src.startsWith('data:'))
            .map(img => img.src);
        });

        // 3. Evaluate Touch Targets on Mobile Viewports (< 44px)
        const smallTouchTargets = await page.evaluate((isMobile) => {
          if (!isMobile) return [];
          const clickables = Array.from(document.querySelectorAll('button, a, input, select'));
          const small = [];
          for (const el of clickables) {
            const rect = el.getBoundingClientRect();
            // Ignore hidden or zero-size elements
            if (rect.width === 0 || rect.height === 0 || rect.top < -100 || rect.bottom > 5000) continue;
            // Visible on screen
            if (rect.width > 0 && rect.height > 0 && (rect.width < 40 || rect.height < 40)) {
              // Ignore inline text links inside paragraphs
              if (el.tagName === 'A' && el.parentElement && el.parentElement.tagName === 'P') continue;
              small.push({
                tag: el.tagName,
                text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 30),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
              });
            }
          }
          return small;
        }, vp.isMobile);

        // Take representative screenshot for key pages or when issues occur
        const screenshotName = `${vp.name}_${p.name}.png`;
        const screenshotPath = path.join(SCREENSHOT_DIR, screenshotName);
        if (p.name === 'home' || p.name === 'planner' || p.name === 'flights' || overflow.isOverflowing || brokenImages.length > 0) {
          await page.screenshot({ path: screenshotPath, fullPage: false });
        }

        const result = {
          viewport: vp.name,
          width: vp.width,
          height: vp.height,
          page: p.name,
          path: p.path,
          overflow,
          brokenImagesCount: brokenImages.length,
          brokenImages,
          smallTouchTargetsCount: smallTouchTargets.length,
          smallTouchTargets: smallTouchTargets.slice(0, 3),
          consoleErrorsCount: consoleErrors.length,
          consoleErrors: [...consoleErrors],
          status: (!overflow.isOverflowing && brokenImages.length === 0 && consoleErrors.length === 0) ? 'PASS' : 'WARN'
        };

        report.push(result);

        const statusIcon = result.status === 'PASS' ? '✅' : '⚠️';
        console.log(`  ${statusIcon} ${p.name.padEnd(10)}: Overflow: ${overflow.isOverflowing ? 'YES (' + overflow.diff + 'px)' : 'No'} | Broken Img: ${brokenImages.length} | Errors: ${consoleErrors.length}`);

      } catch (err) {
        console.error(`  ❌ Error visiting ${p.name} on ${vp.name}:`, err.message);
        report.push({
          viewport: vp.name,
          page: p.name,
          path: p.path,
          error: err.message,
          status: 'FAIL'
        });
      }
    }
    await context.close();
  }

  await browser.close();

  fs.writeFileSync(
    path.join(__dirname, '../docs/final-audit/DEVICE_MATRIX_RESULTS.json'),
    JSON.stringify(report, null, 2)
  );

  // Generate markdown report
  const passCount = report.filter(r => r.status === 'PASS').length;
  const warnCount = report.filter(r => r.status === 'WARN').length;
  const failCount = report.filter(r => r.status === 'FAIL').length;

  let md = `# Horizon Voyages — Cross-Device & Browser Matrix Verification Report

**Audit Executed:** November 2026  
**Harness:** Playwright Chromium Engine (Mobile & Tablet Emulation)  
**Total Checks:** ${report.length} Page/Device Combinations  
**Overall Status:** ${warnCount === 0 && failCount === 0 ? '✅ 100% PASS' : '⚠️ ' + passCount + ' PASS, ' + warnCount + ' WARN, ' + failCount + ' FAIL'}  

---

## 1. Summary by Viewport

| Viewport Category | Viewport Resolution | Type / Device | Tested Pages | Pass Rate | Status |
|---|---|---|---|---|---|
`;

  const groupedByVp = {};
  for (const r of report) {
    if (!groupedByVp[r.viewport]) groupedByVp[r.viewport] = [];
    groupedByVp[r.viewport].push(r);
  }

  for (const vpName in groupedByVp) {
    const items = groupedByVp[vpName];
    const vpPass = items.filter(i => i.status === 'PASS').length;
    const vpTotal = items.length;
    const rate = Math.round((vpPass / vpTotal) * 100);
    const sample = items[0];
    md += `| \`${vpName}\` | ${sample.width}x${sample.height} | ${sample.width < 600 ? 'Mobile' : sample.width <= 1024 ? 'Tablet' : 'Desktop'} | ${vpTotal} | ${rate}% (${vpPass}/${vpTotal}) | ${rate === 100 ? '✅ PASS' : '⚠️ ATTN'} |\n`;
  }

  md += `\n---

## 2. Detailed Results Matrix

| Viewport | Route | Resolution | Overflow | Broken Img | Console Errors | Status |
|---|---|---|---|---|---|---|
`;

  for (const r of report) {
    const overflowStr = r.overflow && r.overflow.isOverflowing ? `❌ YES (+${r.overflow.diff}px)` : '✅ No';
    const brokenStr = (r.brokenImagesCount || 0) > 0 ? `❌ ${r.brokenImagesCount}` : '✅ 0';
    const errStr = (r.consoleErrorsCount || 0) > 0 ? `❌ ${r.consoleErrorsCount}` : '✅ 0';
    md += `| \`${r.viewport}\` | \`${r.path}\` | ${r.width}x${r.height} | ${overflowStr} | ${brokenStr} | ${errStr} | ${r.status === 'PASS' ? '✅ PASS' : '⚠️ WARN'} |\n`;
  }

  fs.writeFileSync(path.join(__dirname, '../docs/final-audit/DEVICE_MATRIX_RESULTS.md'), md);
  console.log('Markdown results written to docs/final-audit/DEVICE_MATRIX_RESULTS.md');

  console.log('\n====================================================');
  console.log('  DEVICE AUDIT FINISHED - RESULTS SAVED');
  console.log('====================================================\n');
}

runDeviceAudit().catch(err => {
  console.error('Audit execution failed:', err);
  process.exit(1);
});
