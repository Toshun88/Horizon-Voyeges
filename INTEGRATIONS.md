# Horizon Voyages: Service Providers & Adapters Specification (`INTEGRATIONS.md`)

This document details the production, sandbox, and mock integration architecture of **Horizon Voyages**, including active adapters, required environment variables, supported API endpoints, error handling, and stubs.

---

## 🏗️ Architecture Overview

All external integrations sit strictly behind TypeScript service provider interfaces:
- `FlightProvider` (`searchFlights`, `getFare`, `createBooking`)
- `HotelProvider` (`searchHotels`, `getHotelBySlug`, `createBooking`)
- `BusProvider` (`searchBuses`)
- `LaunchProvider` (`searchLaunches`)
- `PaymentProvider` (`initiatePayment`, `verifyPayment`, `refundPayment`)
- `NotificationProvider` (`sendBookingEmail`, `sendBookingSms`, `getWhatsAppShareUrl`)

### Provider Switching Engine
The active adapter for every service is determined dynamically at runtime based on environment variables validated at startup by Zod in `lib/serverConfig.ts`.

| Service | Environment Selector | Allowed Values | Active Default |
| :--- | :--- | :--- | :--- |
| **Payment Gateways** | `PAYMENT_GATEWAYS` | `mock`, `sslcommerz,bkash,nagad` | `mock` |
| **Flights** | `FLIGHT_PROVIDER` | `mock`, `amadeus`, `sabre`, `aggregator` | `mock` |
| **Hotels** | `HOTEL_PROVIDER` | `mock`, `hotelbeds`, `custom` | `mock` |
| **Bus & Launch** | `BUS_PROVIDER`, `LAUNCH_PROVIDER` | `mock`, `local_inventory` | `mock` |
| **Notifications** | `NOTIFICATION_PROVIDER`, `SMS_PROVIDER` | `mock`, `smtp`, `bangladesh_sms` | `mock` |

---

## 1. 💳 Payment Gateways (`services/payments`)

### A. SSLCommerz Adapter (`SslCommerzPaymentAdapter`)
- **Primary Use**: Bangladeshi Credit/Debit cards (Visa, MasterCard, UnionPay, Amex), internet banking (City Touch, BRAC Bank, EBL Skybanking), and Rocket.
- **Environment Variables**:
  - `SSLCOMMERZ_STORE_ID`: Merchant Store ID.
  - `SSLCOMMERZ_STORE_PASSWORD`: Merchant Store Password.
  - `SSLCOMMERZ_IS_LIVE`: `true` for production, `false` for sandbox.
- **Endpoints**:
  - Initiation: `POST /gwprocess/v4/api.php`
  - Validation: `GET /validator/api/validationserverAPI.php`
  - Refund: `POST /validator/api/merchantTransIDvalidationAPI.php`
- **Security & Integrity**:
  - Validates `verify_sign` against `verify_key` MD5 hash with store password.
  - Server-to-server validation query before updating payment state.
  - Verifies exact amount and currency against `Booking.totalAmount`.

### B. bKash Tokenized Checkout Adapter (`BkashPaymentAdapter`)
- **Primary Use**: bKash direct wallet payments, seamless 1-click checkout, refunds.
- **Environment Variables**:
  - `BKASH_APP_KEY`, `BKASH_APP_SECRET`: Developer portal credentials.
  - `BKASH_USERNAME`, `BKASH_PASSWORD`: Merchant API credentials.
  - `BKASH_BASE_URL`: `https://tokenized.sandbox.bka.sh/v1.2.0-beta` (Sandbox) / `https://tokenized.pay.bka.sh/v1.2.0-beta` (Live).
- **Features**:
  - Automatic `grantToken` and `refreshToken` with in-memory TTL caching.
  - `createPayment` (`mode: '0011'`) with callback URL redirect.
  - `executePayment` triggered upon user completion.
  - Status query and refund endpoint integration.

### C. Nagad DFS Adapter (`NagadPaymentAdapter`)
- **Primary Use**: Nagad Direct Financial Services (MFS).
- **Environment Variables**:
  - `NAGAD_MERCHANT_ID`: Nagad Merchant Account ID.
  - `NAGAD_PUBLIC_KEY`: Nagad PG RSA 2048-bit Public Key.
  - `NAGAD_PRIVATE_KEY`: Horizon Voyages RSA 2048-bit Private Key.
  - `NAGAD_BASE_URL`: Nagad DFS gateway endpoint.
- **Features**:
  - RSA PKCS1-v1_5 / OAEP encryption of payment parameters.
  - SHA256withRSA digital signature for non-repudiation.
  - Callback verification at `/api/webhooks/nagad`.

### D. Payment State Machine (`lib/paymentStateMachine.ts`)
- **States**: `INITIATED` -> `PENDING` -> `PAID` -> `FAILED` / `CANCELLED` / `REFUNDED` / `PARTIALLY_REFUNDED`.
- Every transition is logged in `PaymentLog` with timestamp, actor, and raw redacted payload.
- Enforces idempotency: Duplicate webhook calls return HTTP 200 without double-ticketing.

---

## 2. ✈️ Flight API Providers (`services/flights`)

### A. Amadeus Self-Service (`AmadeusFlightAdapter`)
- **Status**: **PRODUCTION-READY ADAPTER**
- **Environment Variables**:
  - `FLIGHT_API_KEY`: Amadeus Client ID.
  - `FLIGHT_API_SECRET`: Amadeus Client Secret.
  - `FLIGHT_BASE_URL`: `https://test.api.amadeus.com` (Test) / `https://api.amadeus.com` (Live).
- **Features**:
  - `searchFlights`: Queries `/v2/shopping/flight-offers` with route, dates, passenger count, cabin class.
  - `getFare`: **NEVER CACHED**. Re-prices offer via `/v1/shopping/flight-offers/pricing` before payment.
  - `createBooking`: Issues PNR order via `/v1/booking/flight-orders`.
  - Circuit Breaker (`lib/circuitBreaker.ts`) with exponential backoff on supplier timeouts.
  - Search results cached in-memory for 5 minutes (`CACHE_TTL_MS = 300000`).
  - Response mapper: `services/flights/amadeusMapper.ts` with recorded test fixtures.

### B. Sabre GDS Stub (`SabreFlightAdapter`)
- **Status**: **TYPED STUB**
- **Endpoints Stubs**:
  - Bargain Finder Max (BFM): `/v4/offers/shop`
  - Create Passenger Name Record (CreatePNR): `/v2.4.0/passenger/records`
- **Requires Owner Action**: Sabre contract, PCC (Pseudo City Code), and EPR credentials.

### C. BD Aggregator Stub (`AggregatorFlightAdapter`)
- **Status**: **TYPED STUB**
- **Coverage**: Direct NDC connections for Biman Bangladesh, US-Bangla, Novoair, and Air Astra.

---

## 3. 🏨 Hotel, Bus & Launch Integrations (`services/hotels`)

### A. Hotelbeds APItude (`HotelbedsAdapter`)
- **Status**: **PRODUCTION-READY ADAPTER**
- **Environment Variables**:
  - `HOTEL_API_KEY`, `HOTEL_API_SECRET`.
  - `HOTEL_BASE_URL`: `https://api.test.hotelbeds.com` / `https://api.hotelbeds.com`.
- **Features**:
  - SHA-256 dynamic authentication signature (`Api-Key + Secret + EpochSeconds`).
  - Search availability, room rates, and cancellation policies.

### B. Local Inventory & Concurrency Locking (`lib/inventoryLock.ts`)
- **Features**:
  - Database concurrency locks for hotel rooms, bus seats, and launch cabins.
  - Prevents race conditions and double-bookings.
  - Auto-expires locks after 30 minutes if checkout is abandoned.
  - Admin management at `/api/admin/inventory`.

---

## 4. 📬 Notifications & Documents (`services/notifications`)

### A. SMTP Email (`SmtpEmailAdapter`)
- Rich HTML e-ticket vouchers, payment receipts, and travel advisories.
- Enqueues into `NotificationJob` table for persistent delivery tracking.

### B. Bangladeshi SMS (`BangladeshSmsAdapter`)
- Normalizes Bangladeshi mobile numbers (`88018...`).
- Dispatches PNR alerts and OTP codes.

### C. PDF E-Ticket & Calendar
- Standalone vector printable layout (`lib/pdfTicketGenerator.ts`).
- `.ics` calendar exports for Apple Calendar, Outlook, and Google Calendar.
