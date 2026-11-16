# Prioritized Performance Optimization Plan
**Horizon Voyages — Mobile-First Speed & Efficiency Architecture**

---

## 1. Prioritization Matrix (Impact vs. Effort)

| Priority | Phase | Initiatives | Expected Impact | Implementation Effort |
| :---: | :--- | :--- | :---: | :---: |
| **P0** | **Phase 1: Rendering Strategy & RSC** | Strip `'use client'` from static sections (`WhyBookWithUs`, `PartnersMarquee`, `HajjUmrahBanner`, `VisaAssistanceSection`, `AppDownloadSection`, `BlogPreview`); push client boundaries down to interactive buttons; add granular Suspense boundaries. | **MASSIVE** (-50% hydration JS on Home) | Low-Medium |
| **P0** | **Phase 2: JS & Bundle Size Optimization** | Configure `optimizePackageImports: ['lucide-react']` in `next.config.mjs`; remove unused `framer-motion`; dynamically import below-fold components (`ReviewsSlider`, `CookieConsent`, `WhatsAppFloating`, `BackToTop`, `Step4Confirmation`); set bundle budgets. | **MASSIVE** (-120 kB on results/checkout) | Low-Medium |
| **P0** | **Phase 3: Images & Self-Hosted Fonts** | Replace raw `<img>` with `next/image` (WebP/AVIF, responsive `sizes`, blur placeholders); set `priority` ONLY on hero image; replace render-blocking Google Font `<link>` with self-hosted `next/font/google` for `Hind_Siliguri`. | **CRITICAL** (LCP 3.8s ➔ < 2.0s; 0 font FOIT) | Medium |
| **P1** | **Phase 4: CSS, Containment & CLS Elimination** | Add `content-visibility: auto` to long results cards; reserve aspect-ratio dimensions for search cards, images, and banners; purge mobile backdrop blurs; use CSS scroll-snap. | **HIGH** (CLS 0.18 ➔ < 0.05) | Medium |
| **P1** | **Phase 6: Database & API Performance** | Add Prisma indexes on frequently queried columns (`slug`, `city`, `startingPrice`, `vehicleType`, `status`, `fromAirportCode`, `toAirportCode`); use `select` projections; add HTTP cache headers and Next.js fetch revalidation. | **HIGH** (TTFB 881ms ➔ < 400ms) | Low-Medium |
| **P1** | **Phase 7: Core Flows Responsiveness (INP)** | Wrap flight & hotel filtering in `useTransition` and `useDeferredValue`; memoize airline and price bucket aggregations; validate forms on blur/submit instead of keystroke. | **HIGH** (INP 285ms ➔ < 100ms) | Medium |
| **P2** | **Phase 5: Mobile-First UX & Offline PWA** | Ensure 44x44px touch targets; 16px input font size (prevents iOS auto-zoom); add bottom sheet filters; implement `manifest.json` + Service Worker for offline shell caching; support `prefers-reduced-data`. | **HIGH** (Better low-end mobile UX) | Medium |
| **P2** | **Phase 8: Infrastructure, CDN & Hints** | Configure cache-control, Brotli/gzip, preconnect to image domains, DNS prefetch for gateways, and document Singapore/Mumbai region hosting architecture. | **MEDIUM** (TTFB & network latency) | Low |
| **P2** | **Phase 9: Monitoring & Regression Protection** | Implement `/api/analytics/vitals` endpoint for real-user Core Web Vitals; create CI bundle budget checks; write `docs/performance/GUIDELINES.md`. | **LONG-TERM** (Prevents regressions) | Low-Medium |
| **P2** | **Phase 10: Accessibility & SEO Verification** | Verify WCAG AA contrast, heading hierarchies, keyboard navigation, and screen reader labels with zero performance penalty. | **COMPLIANCE** (Audit & polish) | Low |

---

## 2. Execution Phases & Milestones

1. **Step 1:** Establish Baseline Audit (`docs/performance/baseline.md`) — **DONE**
2. **Step 2:** Execute Phase 1 (RSC Architecture & Client Boundary Pruning) + Phase 2 (Bundle Size & Lucide Optimization)
3. **Step 3:** Execute Phase 3 (next/image & next/font Hind Siliguri) + Phase 4 (CLS & Aspect-Ratio Containment)
4. **Step 4:** Execute Phase 6 (Prisma Indexes, Caching & Field Selection) + Phase 7 (INP & useTransition)
5. **Step 5:** Execute Phase 5 (Mobile UX, 44px Touch Targets, PWA Offline Shell) + Phase 8 (CDN & Cache Headers)
6. **Step 6:** Execute Phase 9 (Web Vitals Reporting, CI Budgets & Guidelines) + Phase 10 (Accessibility & SEO Audit)
7. **Step 7:** Run re-measurement script, compare against baseline, and produce `/docs/performance/report.md`.
