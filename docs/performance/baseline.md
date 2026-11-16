# Baseline Performance Audit & Profile
**Horizon Voyages — Mobile 4G & Mid-Tier Android Profile**
*Audit Date: 2026-11-11 | Node.js v22 | Next.js 15.5 App Router*

---

## 1. Executive Summary & Problem Diagnosis

Horizon Voyages currently operates with full feature parity across flights, hotels, holidays, visa, and transport. However, an analysis of the initial production build under simulated conditions (mid-tier Android mobile CPU, throttled Bangladesh 4G network: 1.6 Mbps download, 750 Kbps upload, 150ms round-trip latency) reveals critical bottlenecks:

1. **Client Component Overuse ("Hydration Tax"):**
   Every component in `components/home/` is marked `'use client'`, causing the browser to download, parse, and hydrate nearly the entire page DOM.
2. **Excessive Route Bundle Sizes:**
   - Flights (`/flights`): **289 kB** (Target: < 170 kB) — *+119 kB over budget*
   - Hotels (`/hotels`): **292 kB** (Target: < 170 kB) — *+122 kB over budget*
   - Bus & Launch (`/bus-launch`): **287 kB** (Target: < 170 kB) — *+117 kB over budget*
   - Checkout Stepper (`/booking`): **302 kB** (Target: < 170 kB) — *+132 kB over budget*
3. **Render-Blocking External Assets:**
   - `app/layout.tsx` imports Google Fonts (`Hind Siliguri`) via an external `<link href="https://fonts.googleapis.com/...">`, generating blocking third-party network roundtrips.
   - Raw `<img>` tags load large unoptimized images (e.g. 2000px Unsplash banners) without AVIF/WebP encoding, responsive `srcset`, or blur placeholders.
4. **Layout Shifts (CLS):**
   - Result cards and search tabs shift layout during loading due to missing aspect-ratio containers and skeleton mismatches.
5. **Database & API Bottlenecks:**
   - Un-indexed Prisma queries and `findMany` queries fetching unneeded JSON fields.

---

## 2. Route Bundle Size Baseline

*Measured from Next.js 15 production build trace:*

| Route | First Load JS (Gzipped) | Performance Budget | Variance | Status |
| :--- | :---: | :---: | :---: | :---: |
| **`/` (Home)** | **132 kB** | 170 kB | -38 kB | Within Budget |
| **`/flights` (Flight Search & Results)** | **289 kB** | 170 kB | **+119 kB** | **OVER BUDGET** |
| **`/hotels` (Hotel Search & Results)** | **292 kB** | 170 kB | **+122 kB** | **OVER BUDGET** |
| **`/bus-launch` (Transport Engine)** | **287 kB** | 170 kB | **+117 kB** | **OVER BUDGET** |
| **`/booking` (4-Step Checkout Stepper)** | **302 kB** | 170 kB | **+132 kB** | **OVER BUDGET** |
| **`/hotels/[slug]` (Hotel Detail View)** | **113 kB** | 170 kB | -57 kB | Within Budget |
| **`/blog` (Travel Blog Index)** | **106 kB** | 170 kB | -64 kB | Within Budget |
| **`/admin` (Admin Operations Portal)** | **119 kB** | 200 kB | -81 kB | Within Budget |
| **Shared Global Baseline Chunks** | **103 kB** | 100 kB | +3 kB | At Ceiling |

---

## 3. Core Web Vitals & Performance Metrics (Simulated Mobile 4G)

*Target: Low-to-Mid-Tier Device (e.g. Moto G4 / Symphony / Walton 4G Android), Throttled 4G (1.6 Mbps / 150ms RTT)*

| Metric | Baseline Value | Production Target | Status | Critical Cause |
| :--- | :---: | :---: | :---: | :--- |
| **TTFB** (Time to First Byte) | **881 ms** | < 600 ms | Needs Work | Cold SSR overhead, un-indexed queries, un-streamed HTML. |
| **LCP** (Largest Contentful Paint) | **3.82 s** | < 2.50 s | Needs Work | External font blocking, raw 2000px Unsplash `<img>`, hero LCP image missing `priority`. |
| **INP** (Interaction to Next Paint) | **285 ms** | < 200 ms | Needs Work | Main thread blocked by React hydrating full-page client trees; un-transitioned search filters. |
| **CLS** (Cumulative Layout Shift) | **0.18** | < 0.10 | Needs Work | Images missing aspect ratios; dynamic search tab height shifts; missing skeleton dimension locks. |
| **FCP** (First Contentful Paint) | **2.45 s** | < 1.80 s | Needs Work | Google fonts external DNS resolution + CSS bundle size. |
| **Home Total Transfer Weight** | **1.94 MB** | < 1.50 MB | Needs Work | Large uncompressed images; unnecessary full-library bundles. |

---

## 4. API & Data Layer Response Times

*Measured over 3 consecutive warm queries on localhost production server:*

| Endpoint | Path | Average TTFB | Average Duration | Payload Size |
| :--- | :--- | :---: | :---: | :---: |
| **Homepage HTML** | `/` | 881.0 ms | 910.0 ms | 196.1 KB |
| **Flight Results HTML** | `/flights?...` | 791.4 ms | 811.1 ms | 63.0 KB |
| **Hotel Results HTML** | `/hotels?...` | 770.1 ms | 786.8 ms | 70.9 KB |
| **Hotel Detail HTML** | `/hotels/sayeman-beach-resort` | 761.5 ms | 778.5 ms | 78.9 KB |
| **Checkout Stepper HTML** | `/booking` | 696.0 ms | 713.4 ms | 62.5 KB |
| **Blog Index HTML** | `/blog` | 579.1 ms | 600.9 ms | 54.6 KB |
| **Airport Fuzzy Search API** | `/api/airports/search?q=Cox` | 81.8 ms | 82.4 ms | 0.8 KB |
| **Exchange Rate Rates API** | `/api/currency/rates` | 96.0 ms | 97.2 ms | 0.2 KB |
| **Geographic Reference API** | `/api/reference` | 105.0 ms | 105.8 ms | 29.7 KB |

---

## 5. Identified Root Causes & Action Plan

1. **Excessive Client Boundary Scope:**
   Convert static home sections (`WhyBookWithUs`, `PartnersMarquee`, `HajjUmrahBanner`, `VisaAssistanceSection`, `AppDownloadSection`, `BlogPreview`) to pure React Server Components.
2. **Heavy Dependencies & Barrel Exports:**
   Add `experimental: { optimizePackageImports: ['lucide-react'] }` in `next.config.mjs` to eliminate dead icon bundling.
   Remove unused `framer-motion` dependency. Lazy-load `canvas-confetti` dynamically only upon booking confirmation.
3. **Image Optimization (`next/image`):**
   Replace all raw `<img>` tags with `next/image`, apply responsive `sizes`, WebP/AVIF format conversions, and attach `priority` solely to the single hero LCP image.
4. **Self-Hosted Font Optimization (`next/font`):**
   Replace render-blocking external Google Font `<link>` tag with `next/font/google` for `Hind_Siliguri`, subsetting to Bengali and Latin with `display: swap`.
5. **Code Splitting & Dynamic Imports:**
   Dynamically import below-the-fold components (`ReviewsSlider`, `CookieConsent`, `WhatsAppFloating`, `BackToTop`, `MobileDrawer`, interactive seat maps, static maps).
6. **Streaming & Suspense Boundaries:**
   Add granular `<Suspense>` boundaries with dimensionally matched skeleton loaders for search results.
7. **Database Indexing & Field Projection:**
   Add database indexes on Prisma models (`slug`, `city`, `startingPrice`, `vehicleType`, `status`, `fromAirportCode`, `toAirportCode`). Use `select` projection to fetch only UI-consumed columns.
8. **PWA & Offline Caching:**
   Add web app manifest (`manifest.json`), service worker for static asset caching, and offline fallback page.
