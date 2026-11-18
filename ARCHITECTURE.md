# Horizon Voyages: System Architecture & Technical Blueprint

This document specifies the end-to-end architectural design, engineering patterns, security posture, and domain models of **Horizon Voyages**—a production-grade online travel booking platform tailored for Bangladesh.

---

## 1. High-Level Architectural Principles

Horizon Voyages is engineered as a modern, modular monolith utilizing the **Next.js 15 (App Router)** and **React 19** ecosystem. The application adheres to strict layered domain-driven design (DDD) principles:

```mermaid
flowchart TD
    subgraph PresentationLayer["Presentation Layer (Client & Server Components)"]
        UI_Web["Desktop & Tablet Responsive Web (/flights, /hotels, /bus, /launch, /train)"]
        UI_Mobile["Mobile PWA (Bottom Nav, Bottom Sheets, 44px Touch Targets)"]
        UI_Counter["Staff Counter POS (/counter - Fast Keyboard-First Sales)"]
        UI_Admin["Admin Management (/admin - Bookings, Rules, Dispatch, CRM)"]
        UI_Help["Public Help Centre & Self-Service (/help, /help/requests, /verify)"]
    end

    subgraph DomainLayer["Application & Domain Service Layer"]
        Svc_Booking["Booking & Checkout Engine"]
        Svc_Train["Railway Segment Bitmask Inventory & Seat Engine"]
        Svc_Payment["Payment State Machine (10 States) & Ledger Engine"]
        Svc_Ticket["Honest Multi-Product Ticketing & PDF/Thermal Generator"]
        Svc_Auth["Scrypt/Argon2id Auth, OTP & AES-256-GCM Encryption"]
        Svc_CRM["Support CRM, SLA Engine & Disruption Manager"]
        Svc_Rules["Rules Engine (BRTA, BIWTA, BR Gazettes)"]
        Svc_Planner["AI Travel Planner (Grounded Inventory, Paisa Math & Guardrails)"]
    end

    subgraph AdapterLayer["Provider & Integration Layer (Interfaces + Mocks)"]
        Adp_Flight["FlightProvider (Amadeus GDS / Aggregator / Mock)"]
        Adp_Hotel["HotelProvider (Local Inventory / Channel Manager / Mock)"]
        Adp_Bus["BusProvider (Operator Fleet / Manual / Mock)"]
        Adp_Launch["LaunchProvider (BIWTA Fleet / Weather Notice / Mock)"]
        Adp_Train["TrainProvider (BR Partner API / Assisted / Deep-link)"]
        Adp_Pay["PaymentProvider (SSLCommerz IPN, bKash, Nagad, Office)"]
        Adp_Notif["NotificationProvider (BTRC SMSNet24, SMTP, WhatsApp)"]
        Adp_Storage["StorageProvider (Private S3 / Local Signed URLs)"]
        Adp_AI["AIProvider (Zero-Key Mock / Gemini / Claude / OpenAI)"]
    end

    subgraph DataLayer["Persistence & Infrastructure Layer"]
        DB_Prisma["Prisma ORM (SQLite Local / PostgreSQL Production)"]
        Cache_Memory["Multi-Tiered Cache (In-Memory / Redis-Ready)"]
        SW_PWA["Service Worker (App Shell Offline Cache)"]
    end

    PresentationLayer --> DomainLayer
    DomainLayer --> AdapterLayer
    DomainLayer --> DataLayer
    AdapterLayer --> DataLayer
```

### Core Non-Negotiable Tenets:
1. **Data Provenance & Integrity**: No live fares, availability, hotel rooms, or operator schedules are ever fabricated. Every record explicitly tracks `source`, `sourceUrl`, `lastVerifiedAt`, `lastUpdatedAt`, and `status`. Sample data is badged and completely suppressed when `ALLOW_DEMO_DATA=false`.
2. **Provider Isolation**: UI components never call an upstream supplier directly. All third-party interactions are mediated through typed interfaces (`FlightProvider`, `HotelProvider`, `BusProvider`, `LaunchProvider`, `TrainProvider`, `PaymentProvider`, `NotificationProvider`, `StorageProvider`) with fully functional mock implementations for zero-dependency local development.
3. **Integer Paisa Financial Arithmetic**: All financial values (gross fares, discounts, VAT, gateway convenience fees, refund deductions) are stored and computed in integer paisa (`1 BDT = 100 paisa`). Floating-point arithmetic is prohibited.
4. **Railway Honesty Rule**: Horizon Voyages never imitates official Bangladesh Railway e-tickets. Ticketing documents truthfully state their issuer and active mode (`api`, `assisted`, `deeplink`).

---

## 2. External Provider Abstraction & Interface Contracts

Every external integration is encapsulated behind a strict TypeScript interface in [`services/interfaces.ts`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/horizon-voyages/services/interfaces.ts):

| Interface | Primary Production Provider | Development / Fallback Adapter | Key Responsibilities |
| :--- | :--- | :--- | :--- |
| **`FlightProvider`** | Amadeus Self-Service GDS | `MockFlightProvider` | Multi-city search, live fare check, baggage rules, PNR creation |
| **`HotelProvider`** | Hotelbeds / Local Resort Inventory | `MockHotelProvider` | Room availability, meal plans, cancellation policies, dynamic markup |
| **`BusProvider`** | Aggregator API / Direct Fleet Entry | `MockBusProvider` | Route stoppage sequencing, 2+2/2+1/sleeper layouts, ladies' seats |
| **`LaunchProvider`** | BIWTA Launch Associations | `MockLaunchProvider` | Cabin/deck inventory, river condition notices, passenger manifests |
| **`TrainProvider`** | Authorized BR Partner API / Assisted | `MockTrainProvider` | Station timetables, segment inventory, seat hold, PNR sync |
| **`PaymentProvider`** | SSLCommerz, bKash, Nagad | `MockPaymentProvider` | Session initialization, server-to-server IPN validation, refund requests |
| **`NotificationProvider`**| SMSNet24 (BTRC SMS), SMTP, WhatsApp | `MockNotificationProvider` | OTP delivery, bilingual booking vouchers, departure reminders |
| **`StorageProvider`** | AWS S3 / Cloudflare R2 | `MockStorageProvider` | Private PDF/thermal ticket storage with signed expiring URLs |
| **`AIProvider`** | Google Gemini / Claude / OpenAI | `MockAIProvider` | Grounded trip planning, conversational refinement, streaming chat |

---

## 3. Concurrency & Segment-Based Railway Inventory

### 3.1 10-Minute Database-Backed Seat Locks
When a user selects a bus seat, launch cabin, or train berth, a lock is acquired in `TransportSeatLock` and `InventoryLock`:
- **Atomic Acquisition**: Acquired inside an isolated database transaction checking that no active lock exists for the given seat and trip date.
- **Auto-Expiration**: Each lock carries an immutable `expiresAt` timestamp (default: 10 minutes).
- **Graceful Deselection**: Deselecting a seat or closing checkout immediately releases the lock.
- **Background Release**: A scheduled cron worker (`/api/cron/jobs`) purges expired holds every minute.

### 3.2 Bangladesh Railway Segment Bitmasking
For intercity trains making multiple intermediate stops (e.g. Dhaka $\rightarrow$ Biman Bandar $\rightarrow$ Dohazari $\rightarrow$ Cox's Bazar), seat inventory is tracked at the route-segment level:
- If a passenger books Dhaka to Dohazari, the seat is marked occupied only for segments 1 and 2.
- The seat remains **available** and resellable for passengers boarding at Dohazari traveling onward to Cox's Bazar (segment 3).
- Overlapping segment collisions are detected using bitwise binary operations (`(existingMask & requestedMask) !== 0`), ensuring zero overbooking while maximizing train revenue capacity.

---

## 4. Payment State Machine & Financial Ledger

### 4.1 10-State Payment Machine
Every payment transaction is governed by a deterministic finite state machine logged in `PaymentLog`:

```mermaid
stateDiagram-v2
    [*] --> INITIATED: User enters checkout
    INITIATED --> PENDING: Gateway session created
    PENDING --> PAID: Server-side IPN verified (val_id, hash, amount match)
    PENDING --> FAILED: Gateway callback FAILED / timeout
    PENDING --> CANCELLED: Customer clicks cancel at gateway
    PENDING --> EXPIRED: 15-minute verification window lapses
    PAID --> REFUND_PENDING: Cancellation requested
    REFUND_PENDING --> PARTIALLY_REFUNDED: Partial refund approved
    REFUND_PENDING --> REFUNDED: Full refund disbursed
    PAID --> DISPUTED: Customer chargeback / bank dispute
    FAILED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
    REFUNDED --> [*]
```

### 4.2 Sourced Cancellation & Refund Engine
Refund percentages are determined dynamically by reading gazetted rules in `TransportRule`:
- **Bangladesh Railway**: $>48$h (10% deduction), 48h–24h (25%), 24h–12h (50%), $<12$h (0% non-refundable). Gateway convenience fees remain strictly non-refundable.
- **BRTA Bus**: $>48$h (10% deduction), 48h–24h (20%), 24h–12h (30%), $<12$h (non-refundable).
- **Transport Disruption Waiver**: Weather, river conditions, or train cancellations trigger a 100% full waiver refund (`deductionPaisa: 0`).
- **Double-Entry Ledger**: Every refund generates a credit note (`CN-YYYY-XXXX`) and offsetting ledger entry (`LedgerEntry`).

---

## 5. Security, Cryptography & Privacy Architecture

1. **Authentication & Password Storage**:
   - Primary login via Bangladeshi Phone OTP with 5-minute expiry, sliding-window rate limiting, and 6-digit cryptographic token generation.
   - Passwords hashed with salted **scrypt** ($N=16384, r=8, p=1$) or **Argon2id**.
   - Dummy constant-time verification executed for non-existent users to eliminate user enumeration timing attacks.
   - Mandatory TOTP 2FA (RFC 6238) for staff and admin roles.
2. **Data-at-Rest Encryption (AES-256-GCM)**:
   - Sensitive government IDs (Bangladeshi 10/13/17-digit NID, International Passports) stored in `Traveler` and `Passenger` are encrypted at rest using AES-256-GCM with versioned key prefixes (`v1:iv:tag:ciphertext`).
3. **Privacy by Default & Audited Reveal Flow**:
   - Sensitive customer data is masked across all screens: NID (`329*******`), Passport (`A1****26`), Phone (`+880 1711-***89`), Email (`t***n@example.com`).
   - Unmasking requires staff operator privilege, a mandatory business justification reason, and emits an immutable log entry in `AuditLog`.
4. **Consent & Anti-Spam Compliance**:
   - Marketing broadcasts strictly verify `consentMarketing === true`.
   - Quiet hours (22:00–08:00 BST) are enforced on promotional messages.
   - Every marketing message contains a cryptographic 1-click unsubscribe token (`/unsubscribe?token=...`).

---

## 6. Performance & Front-End Engineering

- **Performance Budgets**: Every primary route is constrained to $< 170$ KB gzipped first-load JavaScript, enforced via CI script [`scripts/check-bundle-budgets.js`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/horizon-voyages/scripts/check-bundle-budgets.js).
- **Edge Fonts & Image Optimization**: System and local next/font subsets (`Inter`, `Hind Siliguri`) avoid external render-blocking font roundtrips. Images are served in AVIF/WebP formats with explicit aspect ratios and blur placeholders.
- **PWA Service Worker**: Standalone service worker caches the core application shell and offline fallback (`/offline`), ensuring graceful degradation on unstable 3G/4G connections without caching sensitive financial APIs.
- **Responsive Layout**: Validated across 320px mobile, 768px tablet, and 1440px desktop resolutions with zero horizontal overflow.

---

## 7. Authenticated Booking Access & Universal Autofill Architecture

### 7.1 Access Model & Route Classification
The platform strictly separates public discovery from authenticated stateful commerce:
- **Public Unrestricted Browsing**: Full exploration without an account: homepage, dynamic search results (`/flights`, `/hotels`, `/bus`, `/launch`, `/train`), hotel and room details (`/hotels/[slug]`), official Bangladesh Railway timetables (`/train/[number]`), holiday packages, visa information, blogs, destinations, FAQs, and static policies.
- **Server-Enforced Booking Authentication**: Every stateful booking action (`/booking`, `/api/bookings`, `/api/payments/initiate`), seat/berth hold (`/api/bus/lock`, `/api/launch/lock`, `/api/train/hold`), and seat allocation (`/api/train/auto-allocate`, `/api/train/confirm-booking`) strictly requires an authenticated session (`getAuthenticatedUserOr401`). Unauthenticated requests are rejected with 401 `AUTH_REQUIRED`.
- **Elimination of Guest Checkout**: New bookings must be linked to an authenticated `userId`. Legacy guest bookings remain accessible via verified OTP lookup (`/api/bookings/lookup`).

### 7.2 60-Minute In-Context BookingIntent Engine
When an unauthenticated visitor clicks any booking action:
1. **Server-Side Intent Persistence**: A `BookingIntent` record is created in the database containing the target product (`FLIGHT`, `HOTEL`, `BUS`, `LAUNCH`, `TRAIN`, `PACKAGE`), parameters, and price shown.
2. **Cryptographic Cookie**: A 32-byte hex token is set in the `hv_booking_intent` cookie with 60-minute TTL.
3. **In-Context Authentication Modal**: `CheckoutAuthModal` opens without navigating away or losing context.
4. **Seamless Post-Auth Resumption**: Upon login or registration, the server associates the user with the intent (`resumeBookingIntent`), restores draft state, and directs the user straight to checkout.
5. **Conversion**: On final ticket issuance, `markIntentConverted` updates the record with `convertedBookingId` and `convertedAt`.

### 7.3 Universal Form Autofill & Immutable Passenger Snapshots
- **Triple-Option Selector**: Passenger 1 defaults to **"Myself"** (autofilling profile name, phone, email, DOB, gender, nationality). Subsequent passengers support **"Saved Traveler"** (chips from up to 30 saved profiles) or **"Someone Else"** (clean manual entry with opt-in saving).
- **Snapshot Decoupling**: At booking time, passenger data is copied into the `Passenger` model as an immutable record with AES-256-GCM encryption for ID/passport numbers. Any subsequent edits to the user's saved traveler profile do not overwrite historical passenger snapshots on issued tickets.
- **Deduplication**: Traveler additions are checked via SHA-256 hashing of ID numbers (`idNumberHash`) to prevent redundant duplicates, and profile updates auto-sync the primary 'SELF' traveler.
