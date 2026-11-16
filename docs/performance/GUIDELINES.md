# Horizon Voyages - Front-End Performance Guidelines

## Target Metrics (Budget Android Device on Throttled Bangladesh 4G)
- **Network Profile**: 1.6 Mbps download, 750 Kbps upload, 150ms RTT (Bangladesh 4G profile)
- **LCP (Largest Contentful Paint)**: < 2.0s (maximum acceptable: 2.5s)
- **INP (Interaction to Next Paint)**: < 100ms (maximum acceptable: 200ms)
- **CLS (Cumulative Layout Shift)**: < 0.05 (maximum acceptable: 0.1)
- **TTFB (Time to First Byte)**: < 600ms
- **Route JS Bundle**: < 170 KB gzipped initial load
- **Home First Load Page Weight**: < 1.5 MB

---

## 1. Client vs. Server Architecture & Service Isolation
1. **Never Import Server Services in Client Components**:
   - `import { flightProvider } from '@/services'` in `'use client'` files imports the entire Node.js server dependency tree (Prisma, crypto, GDS adapters) into client bundles, inflating JS size by 120+ KB.
   - **Correct Pattern**:
     ```typescript
     // In client component:
     import type { FlightResult } from '@/services/interfaces'; // Type only! Stripped at build time.
     ```
   - Fetch data on the server in `page.tsx` and pass via props, or call lightweight API routes (`/api/flights/search`).
2. **Push Client Boundaries Deep**:
   - Keep page shells, layouts, and static content as Server Components.
   - Only wrap interactive elements (search inputs, filter drawers, checkout forms) with `'use client'`.
3. **Dynamic Imports for Non-Critical Flow Steps**:
   - In multistep checkout, dynamically import Steps 2, 3, and 4:
     ```typescript
     const Step2Review = dynamic(() => import('@/components/booking/Step2Review'), { ssr: false });
     ```
   - Heavy visual libraries (`canvas-confetti`, charts) must only be imported inside `useEffect` or dynamically when triggered.

---

## 2. Image Optimization & Layout Stability
1. **Always Use `next/image`**:
   - Never use raw HTML `<img>` tags for dynamic or hero images.
   - Images are automatically transformed to modern AVIF/WebP formats with responsive widths.
2. **Always Provide Explicit `sizes`**:
   - Responsive rules tell the browser which resolution to download before CSS evaluates:
     ```tsx
     <Image
       src={hotel.mainImage}
       alt={hotel.name}
       fill
       sizes="(max-width: 768px) 100vw, 288px"
       className="object-cover"
     />
     ```
3. **Prevent Cumulative Layout Shift (CLS)**:
   - For fluid images, always wrap with a container having explicit dimensions or aspect ratio (`relative h-48 w-full` or `aspect-[16/9]`).
   - Reserve skeleton fallback placeholders that match the exact final rendered height.

---

## 3. Font Optimization
1. **Zero External CSS Font Requests**:
   - Do not use `<link rel="stylesheet" href="https://fonts.googleapis.com/css2...">`. These cause 2 blocking DNS/TLS handshakes and network FOIT.
2. **Self-Hosted via `next/font/google`**:
   - Configured in `app/layout.tsx` with `display: 'swap'` and targeted subsets (`subsets: ['bengali']` for Hind Siliguri, `subsets: ['latin']` for Inter).
   - Embedded as CSS variables without layout shift.

---

## 4. CSS Containment & Rendering Efficiency
1. **Apply `content-visibility: auto` to List Views**:
   - For long lists of search results (flights, hotels, transport departures), off-screen DOM nodes should not trigger layout passes until scrolled near viewport:
     ```css
     .contain-results {
       content-visibility: auto;
       contain-intrinsic-size: 0 160px;
     }
     ```
2. **Touch Targets & Form Accessibility**:
   - Touch targets for interactive buttons, tabs, and counters must be at least `44x44px` on mobile screens.
   - Input fields must have `font-size: 16px` to prevent mobile browser auto-zoom.

---

## 5. Interaction to Next Paint (INP) & Responsiveness
1. **Wrap Filter State Transitions**:
   - When filtering 20+ search items, wrap filter updates in React 18/19's `useTransition` / `startTransition`:
     ```typescript
     const [isPending, startTransition] = useTransition();
     const handleFilterChange = (airline: string) => {
       startTransition(() => {
         setSelectedAirlines(prev => ...);
       });
     };
     ```
   - This ensures clicks and keystrokes register immediately without input lag.
2. **Debounce / Defer Autocomplete Searches**:
   - For airport and city search autocomplete, use `useDeferredValue` or 150ms debounce to avoid overwhelming the rendering pipeline while the user types.

---

## 6. Correctness & Security Over Caching
1. **Never Cache Live Booking or Payment State**:
   - Flight seat availability, hotel inventory, bus seat reservations, and payment verification must NEVER be served from stale client caches.
   - Service worker `public/sw.js` explicitly bypasses all `/api/*`, `/booking/*`, and `/admin/*` routes.
2. **Server-Side Payment Initiation**:
   - Never initiate payment provider SDKs on the client. Always invoke `/api/payments/initiate` server-side to prevent leaking provider adapters or credentials.

---

## 7. Performance Budget & CI Verification
Before merging PRs or deploying:
```bash
npm run build
npm run check:budgets
npm test
```
All routes must pass the 170 KB gzipped JS budget. If a route fails, inspect `.next/app-build-manifest.json` and move heavy imports to Server Components or dynamic imports.
