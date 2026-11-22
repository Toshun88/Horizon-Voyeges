# Horizon Voyages (হরাইজন ভয়েজেস) ✈️🚌🚢🚆🇧🇩

> **A Next-Generation, Mobile-First Online Travel Agency (OTA) for Bangladesh**  
> Civil Aviation Authority of Bangladesh (CAAB) License: `CAAB AT/3891/2024` • IATA Accredited: `IATA 42-3 9102 4`  
> 24/7 WhatsApp Concierge: `+8801675360022` • Hotline: `+8809612004488`

---

## 🌟 Overview & Brand Identity

**Horizon Voyages** is a modern, high-performance Online Travel Agency (OTA) tailored specifically to Bangladeshi travelers. Inspired by the search-first, customer-centric architecture of leading regional platforms (such as GoZayaan), Horizon Voyages delivers an authentic, commercial-grade travel booking experience across all primary travel verticals:

1. **Flights**: Domestic Bangladesh routes (Dhaka, Cox's Bazar, Sylhet, Chattogram, Saidpur, Jashore, Barishal, Rajshahi) and high-demand international routes (Dubai, Bangkok, Singapore, Kuala Lumpur, London, Toronto, Jeddah, Madinah) powered by Amadeus GDS, Sabre adapter stubs, and aggregator integration with 12 major airlines.
2. **Hotels & Resorts**: Luxury, boutique, and heritage stays across Cox's Bazar, Sylhet, Dhaka, Sreemangal, Saint Martin's Island, and Kuakata, backed by verified direct merchant contracts and Hotelbeds APItude live provider adapters.
3. **Inter-District Bus Ticketing** (`/bus`): Complete route networks, real-time departure schedules, operator brand filtering (Green Line, Shohagh, Hanif, Shyamoli, Desh Travels, Saintmartin Hyundai, Ena, S.R. Travels), and interactive visual seat selection maps with ladies-reserved seat policies and atomic concurrency locking.
4. **River Vessel / Launch Cabins** (`/launch`): Full coverage of inland river routes originating from Sadarghat River Port, Dhaka to Barishal, Bhola, Patuakhali, Chandpur, and Hatiya. Verified vessel fleets (MV Manami, MV Sundarban 16, MV Parabat 12, MV Farhan 10, MV Karnaphuli 12) with cabin-tier selection (Single AC, Deluxe Double VIP, Family Suite) and automated BIWTA passenger manifest generation.
5. **Bangladesh Railway (Train)** (`/train` & `/train/[number]`): Official intercity train timetables, stoppage sequences, distance-based fare calculation, and assisted reservation system (`TRAIN_BOOKING_MODE=api|assisted|deeplink`) for Subarna Express, Cox's Bazar Express, Parabat, Turna, Sundarban, Silk City, Benapole Express, and more.
6. **Holiday Packages** (`/holidays`): Curated domestic, international, and Umrah travel itineraries complete with day-by-day accordion schedules, inclusion/exclusion breakdowns, and custom booking/inquiry workflows.
7. **Visa Assistance** (`/visa`): Up-to-date visa requirements and processing guides for 10 top destinations (Thailand, Malaysia, Singapore, UAE, UK, USA, Schengen, Saudi Arabia, Turkey, Canada) with verified government portal and embassy links.
8. **Authentication, Accounts & Universal Autofill** (`/account`, `/login`, `/signup`, `/agent`, `/admin/login`): Server-enforced booking authentication with 60-minute in-context `BookingIntent` resumption; public unrestricted browsing without an account; universal checkout autofill with 'Myself' / 'Saved Traveler' / 'Someone Else' selector; immutable passenger snapshots at booking time; phone OTP (primary BD flow), Email/password, Google OAuth, RFC 6238 TOTP 2FA, AES-256-GCM encrypted traveler profiles with 30-saved-travelers ceiling and SHA-256 deduplication; legacy guest booking verified OTP lookup; and self-service privacy center.
9. **Staff Counter & Branch POS** (`/counter` & `/counter/reports`): High-speed counter terminal for walk-in and phone customers with F1-F8 keyboard shortcuts, cash drawer opening/closing with denomination breakdown (1000 down to 1 BDT), 4-digit quick lock screen, dual-format printing (80mm thermal ESC/POS slips and A4 laser vouchers), barcode scan lookup, stepped cancellations and refunds, corporate credit sales, supervisor PIN gates, and shift double-entry accounting.
10. **Customer Support & CRM Hub** (`/admin/support/inbox`, `/admin/support/tickets`, `/admin/crm/customers`, `/admin/crm/pipeline`, `/admin/crm/quotes`, `/help`, `/help/requests`): Omnichannel shared inbox across WhatsApp, Web Chat, Email, SMS, and Phone call logs; SLA engine with business hours (09:00–21:00 BST) escalation; 360° customer profile with audited PII masking; sales Kanban pipeline with win/loss reasons; branded PDF quote builder with 1-click booking conversion; schedule disruption manager with 100% full waiver refunds; and authentic CSAT/NPS analytics.
11. **Grounded AI Travel Planner** (`/planner`, Header, Hero, `/destinations/[slug]`, `/holidays/[slug]`, `/admin/ai-planner`, `/account?tab=trips`): Multi-modal conversational chat and quick intake form grounded in real internal search engines and database inventory with zero hallucinated fares; deterministic integer paisa budget calculators with dual BDT/USD currency toggle; temporal ordering and pacing validators; conversational refinement ("make it cheaper", "swap days") with plan diffing and version undo; seamless handoff into typed `BookingIntent` drafts enforcing server authentication; private revocable 30-day SHA-256 share links; clean printable PDF/HTML export; group collaboration with voting; smart price drop alerts; offline zero-key `MockProvider` fallback; prompt injection defense and PII sanitization (NID, passports, cards); token budgets and monthly BDT spending controls; and admin telemetry dashboard.

---

## 🛡️ Non-Negotiable Data Integrity & Lineage Rules

Horizon Voyages enforces strict commercial travel data integrity:
1. **Zero Fabrication of Live Inventory:** Live availability, real-time airline fares, seat counts, and hotel room inventory are never fabricated. Live prices and availability come strictly from official supplier APIs or verified owner-contracted inventory.
2. **Zero Competitor Scraping:** Horizon Voyages never scrapes competitor websites (e.g. GoZayaan, airline sites, or OTA portals). All data comes from official APIs, licensed feeds, open permissive datasets, or owner-entered contracts.
3. **Complete Data Provenance:** Every database record carries explicit lineage:
   - `source`: `'open-dataset' | 'manual' | 'supplier' | 'demo'`
   - `sourceId`, `lastUpdatedAt`, `lastVerifiedAt`, and `licenseNote`.
4. **Production Demo Suppression (`ALLOW_DEMO_DATA=false`):**
   - In production (`ALLOW_DEMO_DATA=false`), all simulated demo flights and mock hotels are completely hidden.
   - When no live availability is returned, the UI renders a transparent notification:
     *"Live fares temporarily unavailable for this route. Please contact our 24/7 concierge at +8801675360022."*
   - When demo data is permitted in development, every synthetic card displays an explicit `"Sample data"` badge.
5. **Data Freshness Indicators:** Search result cards display freshness indicators (e.g., `"Updated just now"`, `"Live supplier fare"`, `"Verified property directory"`).

---

## 🔍 Implementation Reality Matrix (Mocked vs. Real vs. Assisted)

| Vertical / Module | Component | Implementation Status | Data Source / Technology |
| :--- | :--- | :--- | :--- |
| **Flights** | Search & Availability | **Real (Sandbox)** / Configurable | Amadeus GDS Self-Service API & Aggregator adapter |
| **Flights** | Ticketing & PNR | **Mock / Sandbox** | Sandbox hold engine generates deterministic PNRs (`HV-XXXX`) |
| **Hotels** | Directory & Metadata | **Real** | Verified contracts in Cox's Bazar, Sylhet, Dhaka |
| **Hotels** | Live Inventory & Rates | **Real (Sandbox)** / Configurable | Hotelbeds APItude adapter with Zod validation |
| **Bus** | Routes & Timetables | **Real & Verified** | BRTA gazetted schedules & verified operator fleets |
| **Bus** | Seat Selection Map | **Real (Interactive)** | Live visual seat builder & grid engine |
| **Bus** | Concurrency Seat Lock | **Real** | Atomic database transaction with TTL lock auto-expiry |
| **Bus** | Refund Calculator | **Real** | Exact stepped BRTA schedule (10% >48h, 25% 24-48h, 50% 12-24h) |
| **Launch** | Vessels & Cabins | **Real & Verified** | BIWTA Sadarghat registered vessels (Manami, Sundarban, etc.) |
| **Launch** | Manifest Generator | **Real** | BIWTA port master passenger manifest export |
| **Train** | Timetables & Stoppages| **Real & Verified** | Bangladesh Railway Official Intercity Timetable (2024–2026) |
| **Train** | Fare Matrix | **Real & Verified** | BR Commercial Code distance-based fare formulas |
| **Train** | Ticket Booking | **Assisted / Deep-Link** | `TRAIN_BOOKING_MODE=assisted` (NID limit 4 verified; owner actions in `OWNER_ACTIONS.md`) |
| **Payments** | SSLCommerz | **Real (Sandbox)** | Ready for live credentials (`SSLCOMMERZ_IS_LIVE=true`) |
| **Payments** | bKash Tokenized | **Real (Sandbox)** | Ready for live credentials (`BKASH_BASE_URL`) |
| **Payments** | Nagad Gateway | **Real (Sandbox)** | 2048-bit RSA encryption and signature generation |
| **Authentication** | Sign Up & Login | **Real** | Phone OTP (E.164), Email/Password (scrypt), Google OAuth |
| **Account Security** | 2FA & Edge Badges | **Real** | RFC 6238 TOTP, HMAC-signed edge badges, 8 recovery codes |
| **Traveler Vault** | PII Encryption & Masking| **Real** | Key-versioned AES-256-GCM at rest, last-4 masking, IDOR defense |
| **Transport Rules** | Policies & Limits | **Real & Dynamic** | Live editable database table (`TransportRule`) linked to official sources |
| **Staff Counter POS** | Terminal & Selling Flow | **Real** | F1–F8 hotkeys, phone customer lookup, seat hold countdown, multi-tender (Cash, bKash, Nagad, Card POS, Bank, Corporate Credit, Split) |
| **Shift Management** | Cash Drawer Float & Close | **Real** | Denomination breakdown (৳1000 to ৳1), live variance calc, supervisor gate (>৳500) |
| **Hardware Printing** | Thermal Slips & A4 Laser | **Real** | 80mm ESC/POS layout (`@media print`), A4 laser voucher, reprint tracking with duplicate watermark |
| **Financial Accounting**| Double-Entry Shift Ledger | **Real** | Shift reconciliation, balanced debits/credits (`LedgerEntry`), corporate credit collections |
| **Omnichannel Inbox** | Unified Staff Desk | **Real & Live** | WhatsApp, Web Chat, Email, SMS, Call logs with identity resolution & canned templates |
| **Support Tickets & SLA**| Case Management & Engine | **Real** | Category-based SLA timers (Dhaka BST business hours), breach badges, merge & split |
| **Customer 360 CRM** | Dossier & PII Security | **Real** | Default masked NID/Passport, audited reveal logging, LTV, trip history across verticals |
| **Sales CRM & Quotes** | Pipeline & Itinerary Quotes | **Real** | 6-stage Kanban board, integer paisa builder, branded PDF quote, 1-click booking convert |
| **Disruption Manager** | Bulk Passenger Alerts & Waiver | **Real** | Auto-queries affected PNRs, broadcasts multi-channel alerts, 100% waiver refunds |
| **Customer Insights** | CSAT & NPS Satisfaction | **Real** | Authentic CSAT & NPS calculated purely from real `SurveyResponse` rows (Zero padding) |
| **AI Travel Planner** | Grounded Itineraries & Options | **Real & Grounded** | Real DB inventory tools, deterministic paisa math, zero-key offline MockProvider + Gemini/Claude/GPT adapters |

---

## 🎨 Design System & Accessibility

- **Color Palette**:
  - **Navy** (`#0B2545`): Primary text, header, branding, high contrast.
  - **Orange** (`#F5A623`): Call-to-action buttons, promo highlights, energetic accents.
  - **Teal** (`#14B8A6`): Success confirmations, verified badges, refund statuses.
  - **Light Grey** (`#F5F7FA`): Soft, eye-pleasing background cards.
  - **Dark Blue** (`#134074`): Subtle borders, active tabs, secondary navigation.
- **Typography**: Inter / Poppins with strict 16px minimum body typography, accessible WCAG AA color contrast, keyboard focus rings, and screen-reader labels.
- **Mobile-First Layout**:
  - Tested and pixel-perfect at **375px (iPhone SE)**, **768px (iPad Mini)**, and **1440px (Desktop)**.
  - Sticky header with quick language (English / বাংলা) and currency (BDT / USD) switchers.
  - Mobile bottom navigation bar: **Home**, **Flights**, **Hotels**, **Trips**, and **Account**.
  - Slide-in side drawer for additional menus (Bus, Launch, Train, Holidays, Visa, Offers, Blog, Support).
  - Floating WhatsApp concierge button (`+8801675360022`) and mobile tap-to-call hotline (`+8809612004488`).
  - First-load JavaScript bundle strictly capped under **170 KB gzipped** for budget 4G mobile performance.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS + Lucide React icons + Framer Motion (subtle UI transitions)
- **Forms & Validation**: React Hook Form + Zod
- **Database & ORM**: Prisma ORM with SQLite (`prisma/dev.db`), architected with PostgreSQL-ready schema conventions
- **State Management**: Zustand stores for Search, Cart, Booking flow, Auth, Currency/Language preferences
- **Internationalization (i18n)**: English and বাংলা (Bengali numerals and localized translations)
- **Data Engineering**: OpenFlights, OurAirports, Bangladesh Bureau of Statistics open geography, Bangladesh Railway timetable, BIWTA launch registries, BRTA bus fares, and live currency rates engine (open.er-api.com).
- **Security & Payments**: SSLCommerz, bKash Tokenized, Nagad PGW, AES-256-GCM encryption, HMAC-SHA256 signature verification, inventory concurrency locks.

---

## 🚀 Quick Start & Installation

### Prerequisites
- Node.js 18.x or 20.x+
- npm 9.x+

### 1. Install Dependencies
```bash
cd horizon-voyages
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Key configuration parameters:
```env
APP_ENV="development"
ALLOW_DEMO_DATA="true"                 # Set to false in production to suppress synthetic mock data
DATABASE_URL="file:./dev.db"
FLIGHT_PROVIDER="mock"                 # mock | amadeus | sabre | aggregator
HOTEL_PROVIDER="mock"                  # mock | hotelbeds | custom
TRAIN_BOOKING_MODE="assisted"          # api | assisted | deeplink
PAYMENT_GATEWAYS="sslcommerz,bkash,nagad"
ADMIN_PASSCODE="horizon2026admin"
```

### 3. Initialize & Seed Verified Datasets
Push Prisma schema and seed 20 verified airports, 12 airlines, 64 districts, 17 bus & launch operators, 105 scheduled departures, 3,360 bus seats, 19 railway stations, 9 intercity trains, 34 stoppages, and 11 official transport rules:
```bash
npx prisma db push
node prisma/seed.js
node scripts/seed-counter-data.js
node scripts/seed-support-crm.js
```

### 4. Run Automated Test Suite
```bash
npm test
```
Executes 35+ comprehensive unit, integration, and security tests covering:
- Transport seat concurrency locking and atomic rollback
- Stepped refund calculations based on BRTA and Bangladesh Railway rules
- Train stoppage order validation and 4-ticket NID limit enforcement
- River vessel cabin pricing and BIWTA manifest compliance
- Amadeus GDS mapping & baggage allowance parsing
- Payment state machine (idempotency, tampered amount rejection)
- SSLCommerz IPN hash signature verification
- Data engineering rules & `ALLOW_DEMO_DATA=false` enforcement
- Full sandbox end-to-end booking flow

### 5. Check Bundle Budgets (170 KB limit)
```bash
npm run check:budgets
```
Verifies all core routes (`/`, `/flights`, `/hotels`, `/bus`, `/launch`, `/train`) remain within the 170 KB gzipped limit for budget 4G mobile devices.

### 6. Run Development or Production Server
```bash
# Development
npm run dev

# Production Build & Start
npm run build
npm start
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📊 Admin Operations & Data Management

Access the admin portal at `/admin` (Passcode: `horizon2026admin`):
- **Overview & Analytics**: Live revenue charts, booking conversion rates, customer metrics.
- **Customer Support & CRM Suite**:
  - `/admin/support/inbox`: 3-column unified omnichannel inbox with bilingual canned responses and customer context sidebar.
  - `/admin/support/tickets`: SLA tracking with countdown badges, breach alerts, mandatory resolution notes, and ticket merging/splitting.
  - `/admin/crm/customers`: 360-degree customer dossier with default masked NID/passport/phone/email and audited reveal log.
  - `/admin/crm/pipeline` & `/admin/crm/quotes`: Visual sales pipeline with quote builder and 1-click booking conversion.
  - `/admin/support/disruptions`: Transport disruption manager with affected passenger search, bulk SMS/email broadcast, and 100% waiver refund issuance.
  - `/admin/crm/campaigns` & `/admin/support/analytics`: Opt-in marketing campaigns with quiet-hours protection and uninflated real CSAT/NPS metric dashboards.
- **Assisted Train Requests Queue**: Live fulfillment dashboard for railway tickets. Review passenger NIDs, assign official BR PNRs, issue tickets, or initiate refunds with 1 click.
- **Transport Rules Management**: Dynamic policy editor for advance ticket windows, maximum seats per NID, refund deduction schedules, and child policies, linked to official government gazettes.
- **Visual Seat & Cabin Builder**: Interactive canvas to design custom coach layouts (2+2, 2+1 sleeper, river vessel decks) with live seat preview.
- **Master Bookings Directory**: One-click status transitions (CONFIRMED, PENDING, CANCELLED, REFUNDED) with audit logging.
- **MFS & Gateway Reconciliation**: Automated transaction comparison between gateway callback amounts and stored booking totals, flagging mismatches instantly.
- **Bulk CSV Import & Export**: Import and export transport routes, hotels, and packages with built-in row-level validation reporting.

---

## 🧪 Comprehensive Verification & Testing Suite

Horizon Voyages provides a single-command automated platform verification script that executes the complete test suite, database integrity validation, security & secret scans, and bundle budget enforcement:

```bash
# Run complete verification (Tests + DB Invariants + Security Gates + Bundle Budgets)
npm run verify

# Run individual audit suites:
npm test                   # 65+ unit, integration, crypto, and payment state machine tests
npm run audit:matrix       # Playwright 12-viewport cross-device matrix (320px to 2560px)
npm run audit:a11y         # WCAG 2.1 AA automated accessibility audit across core flows
npm run audit:sec          # RBAC, PII AES-256-GCM encryption & static secret leakage audit
npm run audit:db           # Foreign key integrity, orphaned record check & financial invariants
npm run check:budgets      # Enforce 170 KB gzipped client bundle ceiling per route
npm run measure:perf       # Measure live TTFB, payload sizes, and endpoint latencies
```

---

## 📚 Further Documentation

- [`/docs/final-audit/FINAL_SUMMARY.md`](./docs/final-audit/FINAL_SUMMARY.md): Final executive audit summary, scorecard, and resolution report.
- [`/docs/final-audit/FINDINGS.md`](./docs/final-audit/FINDINGS.md): Living defect register with root cause analyses, applied fixes, and status.
- [`/docs/final-audit/DEVICE_MATRIX_RESULTS.md`](./docs/final-audit/DEVICE_MATRIX_RESULTS.md): 12-viewport Playwright matrix test results (100% pass across all viewports).
- [`/docs/final-audit/PERFORMANCE_REPORT.md`](./docs/final-audit/PERFORMANCE_REPORT.md): Benchmarked TTFB, response latencies, and bundle budget report.
- [`/docs/final-audit/ACCESSIBILITY_REPORT.md`](./docs/final-audit/ACCESSIBILITY_REPORT.md): WCAG 2.1 AA accessibility compliance audit report.
- [`/docs/final-audit/SECURITY_REPORT.md`](./docs/final-audit/SECURITY_REPORT.md): Security posture, RBAC, PII encryption, and secret scanning report.
- [`/docs/final-audit/DB_INTEGRITY_REPORT.md`](./docs/final-audit/DB_INTEGRITY_REPORT.md): Database referential integrity, orphan check, and invariant audit report.

- [`ARCHITECTURE.md`](./ARCHITECTURE.md): End-to-end system architecture, domain models, provider abstractions, segment inventory bitmasks, 10-state payment machine, and security blueprint.
- [`SUPPORT_CRM.md`](./SUPPORT_CRM.md): Complete guide to customer support operations, omnichannel inbox, SLA management, masked customer 360 dossiers, sales pipeline & quotes, disruption broadcast & waiver refunds, and authentic CSAT/NPS analytics.
- [`COUNTER.md`](./COUNTER.md): Complete guide to branch counter operations, POS keyboard shortcuts (F1–F8), cash drawer shift reconciliation, denomination math, hardware driver setup, refund rules, and corporate credit sales.
- [`AUTH.md`](./AUTH.md): Complete guide to authentication, phone OTP flows, scrypt password hashing, session tokens, optional TOTP 2FA, and RBAC privilege enforcement.
- [`PAYMENTS.md`](./PAYMENTS.md): Complete architecture of the unified payment system, integer paisa arithmetic, 10-state lifecycle, gateway convenience fees, double-entry ledger, and sourced refund engine.
- [`TICKETING.md`](./TICKETING.md): Comprehensive guide to multi-product e-ticket and voucher generation across all 8 products, railway honesty rule, 256-bit QR verification, staff gate scanner, and print formatting.
- [`DATA_SOURCES.md`](./DATA_SOURCES.md): Comprehensive documentation of every dataset, regulatory authority (BR, BRTA, BIWTA, CAAB), official portal, and data provenance policy.
- [`GO_LIVE.md`](./GO_LIVE.md): Step-by-step production rollout runbook, live callback and webhook configuration, IP whitelisting, pilot transaction verification, and rollback plan.
- [`OWNER_ACTIONS.md`](./OWNER_ACTIONS.md): Step-by-step checklist of commercial agreements, Bangladesh Railway Shohoz partner API requirements, bus operator counter contracts, launch associations, and production payment KYC needed for commercial operation.

---

## 🔐 Verification & Staff Check-In Portals

- **Public Document Verification (`/verify/[code]`):** Public cryptographic authenticity check for any issued ticket or voucher. Confirms validity while strictly masking PII (passenger names and contact details redacted).
- **Staff Boarding Scanner (`/admin/scan`):** Tablet/mobile boarding pass validation tool with duplicate check-in detection for terminal gate officers.


---

## 📄 License & Attribution

Designed and engineered for **Horizon Voyages Bangladesh**. Original branding, iconography, and copywriting. Built with Next.js, Tailwind CSS, Prisma, and Lucide Icons.
