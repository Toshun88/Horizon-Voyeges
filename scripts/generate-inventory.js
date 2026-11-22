const fs = require('fs');
const path = require('path');

function getFiles(dir, match) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of list) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      results = results.concat(getFiles(full, match));
    } else if (!match || match.test(item.name)) {
      results.push(full);
    }
  }
  return results;
}

const pages = getFiles('app', /^page\.(tsx|jsx|js|ts)$/)
  .map(f => f.replace(/^app[\\\/]/, '/').replace(/[\\\/]page\.(tsx|jsx|js|ts)$/, '') || '/')
  .sort();

const layouts = getFiles('app', /^layout\.(tsx|jsx|js|ts)$/)
  .map(f => f.replace(/^app[\\\/]/, '/').replace(/[\\\/]layout\.(tsx|jsx|js|ts)$/, '') || '/')
  .sort();

const apis = getFiles('app/api', /^route\.(ts|js)$/)
  .map(f => f.replace(/^app[\\\/]api[\\\/]/, '/api/').replace(/[\\\/]route\.(ts|js)$/, ''))
  .sort();

const components = getFiles('components', /\.(tsx|jsx)$/)
  .map(f => f.replace(/\\/g, '/'))
  .sort();

const schema = fs.readFileSync('prisma/schema.prisma', 'utf-8');
const models = [...schema.matchAll(/^model\s+(\w+)\s+\{/gm)].map(m => m[1]).sort();

const envExample = fs.readFileSync('.env.example', 'utf-8');
const envVars = [...envExample.matchAll(/^[A-Z0-9_]+(?==)/gm)].map(m => m[0]);

function getPageDesc(r) {
  if (r === '/') return 'Homepage & Omnichannel Search Hero';
  if (r.startsWith('/flights')) return 'Flight Search & Results';
  if (r.startsWith('/hotels')) return 'Hotel Search, Directory & Room Selection';
  if (r.startsWith('/bus')) return 'Inter-district Bus Schedules & Seat Selection';
  if (r.startsWith('/launch')) return 'River Vessel Cabins & BIWTA Passenger Manifest';
  if (r.startsWith('/train')) return 'Bangladesh Railway Intercity Timetables & Seat Request';
  if (r.startsWith('/holidays')) return 'Curated Holiday & Umrah Packages';
  if (r.startsWith('/visa')) return 'Verified Visa Requirements & Checklist';
  if (r.startsWith('/planner')) return 'Grounded AI Travel Planner Workspace';
  if (r.startsWith('/trips')) return 'Public Read-Only Trip Share Portal';
  if (r.startsWith('/account')) return 'Customer Account, Saved Travelers & Trips';
  if (r.startsWith('/booking')) return 'Authenticated Booking Flow & Seat Reservation';
  if (r.startsWith('/counter')) return 'High-Speed Staff Branch POS Counter';
  if (r.startsWith('/admin')) return 'Admin Management, Telemetry & Operations';
  if (r.startsWith('/agent')) return 'B2B Travel Agent Portal';
  if (r.startsWith('/help') || r.startsWith('/contact')) return 'Customer Support & Help Centre';
  if (r.startsWith('/pay')) return 'SSLCommerz Checkout & Payment Token Verification';
  return 'Content / Legal / Utility Page';
}

function getAccessLevel(a) {
  if (a.startsWith('/api/admin')) return 'ADMIN';
  if (a.startsWith('/api/counter')) return 'STAFF/ADMIN';
  if (a.startsWith('/api/agent')) return 'AGENT';
  if (a.startsWith('/api/trips') && !a.startsWith('/api/trips/share')) return 'CUSTOMER (Auth)';
  if (a.startsWith('/api/account')) return 'CUSTOMER (Auth)';
  if (a.startsWith('/api/booking') || a.startsWith('/api/payments')) return 'Mixed / Verified';
  return 'PUBLIC';
}

function getDomain(a) {
  if (a.startsWith('/api/admin/ai-planner') || a.startsWith('/api/planner')) return 'AI Planner';
  if (a.startsWith('/api/auth')) return 'Authentication & Security';
  if (a.startsWith('/api/payments') || a.startsWith('/api/sslcommerz')) return 'Payments & Gateway';
  if (a.startsWith('/api/flights') || a.startsWith('/api/airports')) return 'Flights';
  if (a.startsWith('/api/hotels')) return 'Hotels';
  if (a.startsWith('/api/bus')) return 'Bus';
  if (a.startsWith('/api/launch')) return 'Launch';
  if (a.startsWith('/api/train')) return 'Train';
  if (a.startsWith('/api/admin/crm') || a.startsWith('/api/support')) return 'CRM & Support';
  if (a.startsWith('/api/counter')) return 'Counter POS';
  return 'General / Core API';
}

const inventoryMd = `# Horizon Voyages — Comprehensive System Inventory

**Generated:** November 2026  
**Classification:** Audit Baseline Artifact  
**Environment:** Next.js 15 App Router (React 19, TypeScript, Tailwind, Prisma)  

---

## 1. Application Page Routes (${pages.length} Pages)

| # | Route | Layout Scope | Purpose / Functional Domain |
|---|---|---|---|
${pages.map((p, i) => `| ${i + 1} | \`${p}\` | \`app/layout.tsx\` | ${getPageDesc(p)} |`).join('\n')}

---

## 2. API Routes & Endpoints (${apis.length} Endpoints)

| # | Endpoint | Access Level | Domain |
|---|---|---|---|
${apis.map((a, i) => `| ${i + 1} | \`${a}\` | ${getAccessLevel(a)} | ${getDomain(a)} |`).join('\n')}

---

## 3. UI Component Inventory (${components.length} Components)

| # | Component Path | Category |
|---|---|---|
${components.map((c, i) => `| ${i + 1} | \`${c}\` | ${c.split('/')[1] || 'root'} |`).join('\n')}

---

## 4. Prisma Database Models (${models.length} Models)

${models.map(m => `- \`${m}\``).join('\n')}

---

## 5. Environment Variables & Secret Configuration (${envVars.length} Variables)

${envVars.map(v => `- \`${v}\``).join('\n')}

---

## 6. Provider Adapters & Interfaces

- **FlightProvider**: \`AmadeusFlightProvider\` (Sandbox), \`MockFlightProvider\` (Zero-key fallback)
- **HotelProvider**: \`HotelbedsHotelProvider\` (APItude sandbox), \`MockHotelProvider\`
- **BusProvider**: \`ShohozBusProvider\` / \`MockBusProvider\` (BRTA gazetted fares, interactive seat maps)
- **LaunchProvider**: \`BIWTALaunchProvider\` / \`MockLaunchProvider\` (Sadarghat fleets, cabin tiers)
- **TrainProvider**: \`BangladeshRailwayProvider\` / \`MockTrainProvider\` (Assisted mode & station timetables)
- **PaymentProvider**: \`SSLCommerzPaymentProvider\` (Hosted sandbox & IPN verification), \`MockPaymentProvider\`
- **NotificationProvider**: \`SMSNet24Provider\` (Bangladeshi BTRC SMS sender), \`MockNotificationProvider\`
- **AIProvider**: \`GeminiProvider\` (Google AI Studio REST), \`AnthropicStub\`, \`OpenAIStub\`, \`MockAIProvider\` (Deterministic zero-key)

---

## 7. Roles & Authorization Matrix

- **CUSTOMER**: Standard authenticated traveler. Allowed to save trips, manage travelers, view bookings, request refunds.
- **AGENT**: B2B sub-agent. Allowed access to \`/agent\` portal, wallet top-up, agency commissions, wholesale fares.
- **STAFF**: Customer service and branch counter operator. Access to \`/counter\` (POS ticketing) and \`/admin/support\` (CRM inbox).
- **ADMIN**: Superuser. Unrestricted access to \`/admin\`, price rules, inventory import/export, supplier contracts, reconciliation, and \`/admin/ai-planner\`.
`;

fs.writeFileSync('docs/final-audit/INVENTORY.md', inventoryMd);
console.log('Successfully wrote docs/final-audit/INVENTORY.md');
