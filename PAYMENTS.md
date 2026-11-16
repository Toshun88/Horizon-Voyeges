# Horizon Voyages — Unified Payment System & SSLCommerz Integration

## 1. Architectural Overview
The Horizon Voyages payment system provides enterprise-grade, concurrency-safe financial transaction processing across all Bangladesh and international travel modules (**Flight, Hotel, Package, Bus, Launch, Train, Visa, and Custom Services**).

```
[ User Checkout / POS / Payment Link ]
       │
       ▼
[ Fee Calculator & Channels Config ] ──► Integer Paisa Math (BDT * 100)
       │
       ▼
[ SslCommerzPaymentAdapter / Composite Provider ]
 ├── Mobile Banking: bKash, Nagad, Rocket, Upay (1.5% fee)
 ├── Cards: VISA, Mastercard, AMEX, DBBL Nexus (2.0% fee)
 ├── Internet Banking: City Touch, BRAC Astha, EBL Skybanking (1.8% fee)
 ├── Equal Monthly Installments (EMI): 3, 6, 9, 12 months (0% interest)
 └── Pay at Office / Counter / Direct Bank Deposit (0% free)
       │
       ▼
[ SSLCommerz Gateway Session (/gwprocess/v4/api.php) ]
       │
       ▼
[ Customer Payment on PCI-DSS Level 1 Hosted Portal ]
       │
       ├─────────────────────────────────┬─────────────────────────────────┐
       ▼                                 ▼                                 ▼
[ Success Callback ]             [ Fail Callback ]               [ Cancel Callback ]
(/api/payments/sslcommerz/success) (/api/payments/sslcommerz/fail) (/api/payments/sslcommerz/cancel)
       │
       ▼
[ Server-to-Server Validation API ]
(/validator/api/validationserverAPI.php)
       │
       ├── MD5 IPN Signature Check (verify_sign vs verify_key)
       ├── Strict Amount & Currency Match (amountPaisa === bookingPaisa)
       ├── Anti-Tampering & Risk Level Assessment
       └── Idempotency Guard (WebhookEvent SHA-256)
       │
       ▼
[ Payment State Machine ] ──► Status: PAID
       │
       ├── DocumentGenerator: Official PDF Tickets, Vouchers & Receipts
       ├── Double-Entry Ledger: Cash, Gateway, Sales, VAT
       └── Customer Instant SMS & Email Notifications
```

---

## 2. Strict Financial Rules (Non-Negotiable)

1. **Never Trust Browser Redirect:** A booking transitions to `PAID` ONLY after server-to-server validation API (`validationserverAPI.php`) verification matching status (`VALID` or `VALIDATED`), exact integer BDT paisa amount, currency (`BDT`), `tran_id`, and `store_id`.
2. **MD5 IPN Hash Verification:** Inbound IPN callbacks must verify `verify_sign` against the MD5 hash of parameters specified in `verify_key` concatenated with `store_passwd` MD5.
3. **Zero Raw Card / PIN Storage:** Under no circumstances are card numbers, CVVs, PINs, or OTPs collected or stored on our servers. All sensitive credentials are submitted exclusively inside SSLCommerz's PCI-DSS Level 1 certified environment.
4. **Integer Paisa Math:** All monetary fields are calculated and stored in smallest integer unit (1 BDT = 100 Paisa). Decimal floats are strictly limited to gateway API formatting (`.toFixed(2)`).
5. **Idempotency Guarantee:** Unique constraints on `Payment.transactionId`, `PaymentAttempt.tranId`, and `GatewayTransaction.valId` prevent duplicate charges or multi-crediting.

---

## 3. SSLCommerz Credentials & Configuration

Environment variables configured in `.env.local`:

```bash
# Gateway Selection: 'sslcommerz' for active gateway, 'mock' for local offline unit testing
PAYMENT_PROVIDER=sslcommerz

# Live Mode Switch: false uses sandbox endpoints; true uses production endpoints
SSLCOMMERZ_IS_LIVE=false

# Store Credentials (Sandbox)
SSLCOMMERZ_STORE_ID=horiz6afac933e2a2b
SSLCOMMERZ_STORE_PASSWORD=horiz6afac933e2a2b@ssl
APP_BASE_URL=http://localhost:3000

# Active Channels
PAYMENT_CHANNELS_ENABLED=bkash,nagad,rocket,upay,visa,mastercard,amex,nexus,internet_banking,emi,sslcommerz
```

### Gateway Endpoints

| Operation | Sandbox (`SSLCOMMERZ_IS_LIVE=false`) | Production (`SSLCOMMERZ_IS_LIVE=true`) |
| :--- | :--- | :--- |
| **Session Initiation** | `https://sandbox.sslcommerz.com/gwprocess/v4/api.php` | `https://securepay.sslcommerz.com/gwprocess/v4/api.php` |
| **Order Validation** | `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php` | `https://securepay.sslcommerz.com/validator/api/validationserverAPI.php` |
| **Transaction Query** | `https://sandbox.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php` | `https://securepay.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php` |
| **Initiate Refund** | `https://sandbox.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php` | `https://securepay.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php` |

---

## 4. Sandbox Testing Credentials (Official SSLCommerz Test Instruments)

### Cards

| Brand | Card Number | Expiry | CVV | 3D Secure OTP |
| :--- | :--- | :--- | :--- | :--- |
| **VISA** | `4111 1111 1111 1111` | `12/28` | `888` | `123456` |
| **Mastercard** | `5123 4567 8901 2345` | `10/27` | `777` | `123456` |
| **AMEX** | `3782 8224 6310 005` | Future date | `9999` | `123456` |

### Mobile Financial Services (MFS)

| Service | Sandbox Mobile Number | OTP | PIN |
| :--- | :--- | :--- | :--- |
| **bKash** | `01770618575` (or any valid 017/018/019) | `123456` | `12121` |
| **Nagad** | `01770618576` | `123456` | `12345` |
| **Rocket** | `01770618577-8` | `123456` | `1234` |
| **Upay** | `01770618578` | `123456` | `1234` |

---

## 5. Local IPN Testing via Tunneling

Because SSLCommerz sends server-to-server IPNs to `APP_BASE_URL/api/payments/sslcommerz/ipn`, local development machines require a public tunnel URL.

### Using Cloudflare Tunnel
```bash
cloudflared tunnel --url http://localhost:3000
```

### Using ngrok
```bash
ngrok http 3000
```

Copy the public HTTPS URL (e.g. `https://random-subdomain.ngrok-free.app`) and set in `.env.local`:
```bash
APP_BASE_URL=https://random-subdomain.ngrok-free.app
```
Restart Next.js dev server. SSLCommerz callbacks and IPNs will route directly to your local instance.

---

## 6. Supported Money Flows

1. **Universal Online Checkout:**
   - Unified checkout across all products (Flight, Hotel, Bus, Launch, Train, Package, Visa).
   - Dynamic channel selection with transparent gateway fee display.
   - Immediate redirect to `/booking/status` with 2.5s polling while resolving payment.
2. **Staff Counter POS (`/counter`):**
   - Walk-in and phone bookings handled at physical ticket counters.
   - Cash drawer math with change breakdown (`calculateChange`).
   - Digital payment link / QR code generation for counter customers paying with card or MFS.
3. **Payment Links (`/pay/[token]`):**
   - Admin/support generates branded, time-limited payment links (`app/api/payments/links`).
   - Customer opens link, selects payment method, and checks out securely via SSLCommerz.
4. **Agent & Corporate Top-Up (`/api/agent/topup`):**
   - Travel agents and corporate accounts replenish credit limits or pay off balances online.
5. **Concierge Assisted Train Service Fees:**
   - Complies with Bangladesh Railway Honesty Rule: charges transparent concierge issuance fee, watermarks receipt with `BOOKING RECEIPT`, and confirms seat allocation with official Bangladesh Railway counter agent.
6. **Automated Pending Payment Watchdog:**
   - Background cron job at `/api/cron/payments-check` queries SSLCommerz for payments stuck in `INITIATED` or `PENDING` states, automatically resolving paid bookings and expiring abandoned seat holds.
7. **Reconciliation & Auditing:**
   - Admin screen at `/admin/payments/reconciliation` matches local ledger records against SSLCommerz settlements, detecting any amount or transaction disparity.
