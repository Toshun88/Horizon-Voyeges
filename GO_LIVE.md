# Horizon Voyages: Production Go-Live Runbook (`GO_LIVE.md`)

This runbook provides the definitive, step-by-step procedure for transitioning **Horizon Voyages** from sandbox testing to live commercial operations in Bangladesh.

---

## 📋 Table of Contents
1. [Requires Owner Action (Prerequisites)](#1-requires-owner-action-prerequisites)
2. [Step-by-Step Go-Live Checklist](#2-step-by-step-go-live-checklist)
3. [Environment Configuration Reference](#3-environment-configuration-reference)
4. [Callback & Webhook URL Configuration](#4-callback--webhook-url-configuration)
5. [Live Pilot Transaction & Refund Verification](#5-live-pilot-transaction--refund-verification)
6. [Monitoring, Alerting & Health Checks](#6-monitoring-alerting--health-checks)
7. [Rollback Plan](#7-rollback-plan)

---

## 1. ⚠️ Requires Owner Action (Prerequisites)

Before enabling live production providers, the business owner must complete and verify the following legal and institutional accounts:

| Provider / Entity | Required Contract / Document | Typical Timeline | Action Items |
| :--- | :--- | :--- | :--- |
| **CAAB / Civil Aviation** | Travel Agency Registration & License (`CAAB AT/3891/2024`) | 14-21 days | Valid trade license, TIN, VAT registration certificate, office inspection. |
| **IATA / ATAB** | IATA Travel Agent Accreditation (`IATA 42-3 9102 4`) | 30 days | Bank guarantee, TAAB membership, trained ticketing staff. |
| **SSLCommerz** | Live Merchant Account (Direct Corporate Agreement) | 3-5 days | Commercial agreement, settlement bank account details, signed KYC. |
| **bKash PGW** | bKash Merchant Agreement (Tokenized PGW v1.2) | 5-7 days | Merchant onboarding form, bank statement, IP whitelisting request. |
| **Nagad DFS** | Nagad Corporate Merchant Contract & RSA Key Exchange | 5-7 days | Generate 2048-bit RSA keypair, upload public key to Nagad portal. |
| **Amadeus GDS** | Amadeus Self-Service / Enterprise Contract | 2-3 days | Developer portal production tier upgrade, corporate billing credit card. |
| **Bangladeshi SMS** | Telecom Operator approved Sender ID (`HorizonOTA`) | 2-4 days | BTRC approved letterhead authorization for DLT/Non-masking SMS. |

---

## 2. 🚀 Step-by-Step Go-Live Checklist

### Phase A: Infrastructure & DNS Setup
- [ ] Point production domain (`horizonvoyages.com`) to production load balancer or server IP.
- [ ] Configure TLS/SSL certificate (Let's Encrypt / Cloudflare SSL) with HTTP Strict Transport Security (HSTS).
- [ ] Enable HTTP/2 or HTTP/3 and configure reverse-proxy headers (`X-Forwarded-For`, `X-Forwarded-Proto`).

### Phase B: Server IP Whitelisting
Submit your production server outbound static IP addresses to the respective supplier portals:
- [ ] **SSLCommerz**: Whitelist server IP in SSLCommerz Merchant Panel -> IP Whitelist.
- [ ] **bKash**: Email bKash PGW technical support to bind outbound server IP.
- [ ] **Nagad**: Provide server IPv4 to Nagad technical operations team.
- [ ] **Amadeus**: Add production IP address in Amadeus Developer Dashboard under Production App settings.

### Phase C: Environment Secrets Injection
- [ ] In production hosting (Railway, AWS, or VPS), inject all required environment variables:
  ```bash
  APP_ENV=production
  APP_BASE_URL=https://horizonvoyages.com
  DATABASE_URL="file:/var/data/horizon.db" # or PostgreSQL url
  PAYMENT_GATEWAYS=sslcommerz,bkash,nagad
  FLIGHT_PROVIDER=amadeus
  HOTEL_PROVIDER=hotelbeds
  NOTIFICATION_PROVIDER=smtp
  SMS_PROVIDER=bangladesh_sms
  SSLCOMMERZ_IS_LIVE=true
  SSLCOMMERZ_STORE_ID=<LIVE_STORE_ID>
  SSLCOMMERZ_STORE_PASSWORD=<LIVE_STORE_PASSWORD>
  BKASH_APP_KEY=<LIVE_BKASH_APP_KEY>
  BKASH_APP_SECRET=<LIVE_BKASH_APP_SECRET>
  BKASH_USERNAME=<LIVE_BKASH_USER>
  BKASH_PASSWORD=<LIVE_BKASH_PASS>
  BKASH_BASE_URL=https://tokenized.pay.bka.sh/v1.2.0-beta
  NAGAD_MERCHANT_ID=<LIVE_NAGAD_MERCHANT_ID>
  NAGAD_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n..."
  NAGAD_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n..."
  NAGAD_BASE_URL=https://api.mynagad.com/api/dfs
  FLIGHT_API_KEY=<LIVE_AMADEUS_CLIENT_ID>
  FLIGHT_API_SECRET=<LIVE_AMADEUS_CLIENT_SECRET>
  FLIGHT_BASE_URL=https://api.amadeus.com
  DATA_ENCRYPTION_KEY=<FRESH_32_BYTE_HEX_KEY>
  WEBHOOK_SECRET=<RANDOM_64_CHAR_TOKEN>
  ```

---

## 3. 🔗 Callback & Webhook URL Configuration

Configure the following exact callback and IPN URLs in your merchant dashboards:

### SSLCommerz Merchant Panel
- **Success URL**: `https://horizonvoyages.com/api/payments/sslcommerz/success`
- **Fail URL**: `https://horizonvoyages.com/api/payments/sslcommerz/fail`
- **Cancel URL**: `https://horizonvoyages.com/api/payments/sslcommerz/cancel`
- **IPN (Webhook) URL**: `https://horizonvoyages.com/api/payments/sslcommerz/ipn`

### bKash Developer Portal
- **Callback URL**: `https://horizonvoyages.com/api/webhooks/bkash`

### Nagad Merchant Portal
- **Callback URL**: `https://horizonvoyages.com/api/webhooks/nagad`

---

## 4. 🧪 Live Pilot Transaction & Refund Verification

Before opening to public traffic, perform a controlled BDT 10 or minimum fare live test:
1. **Search**: Search for Dhaka (DAC) to Cox's Bazar (CXB) flight.
2. **Book**: Input test passenger details and proceed to checkout.
3. **Pay via bKash**: Complete payment with a live bKash wallet.
4. **Verification**:
   - Confirm server received webhook and verified transaction server-to-server.
   - Confirm booking status updated to `CONFIRMED` and payment state to `PAID`.
   - Confirm PNR e-ticket is rendered with downloadable PDF voucher.
   - Confirm confirmation email and SMS alerts were received.
5. **Refund Test**:
   - From Admin Dashboard (`/admin`), trigger a partial or full refund for the test booking.
   - Verify refund reaches the customer's wallet and status transitions to `REFUNDED`.

---

## 5. 📊 Monitoring, Alerting & Health Checks

- **System Health**: `GET https://horizonvoyages.com/api/health` (HTTP 200 required).
- **Providers Status**: `GET https://horizonvoyages.com/api/health/providers`.
- **Payment Reconciliation**: `GET https://horizonvoyages.com/api/admin/reconciliation?passcode=horizon2026admin`.
- **Cron Jobs**: Configure system cron to trigger `POST https://horizonvoyages.com/api/cron/jobs` every 15 minutes with header `Authorization: Bearer <WEBHOOK_SECRET>`.

---

## 6. 🔄 Rollback Plan

If an unexpected upstream outage or breaking API change occurs with any payment gateway or GDS supplier:

1. **Instant Adapter Fallback**:
   To immediately switch an unstable provider back to high-fidelity mock without redeploying code:
   ```bash
   # Switch flight back to seeded mock
   FLIGHT_PROVIDER=mock
   # Or switch payments to mock
   PAYMENT_GATEWAYS=mock
   ```
   Restart the container or application instance.
2. **Database Integrity**:
   Existing confirmed bookings, payments, and traveler records remain preserved in SQLite / PostgreSQL.
3. **Customer Notification**:
   Inquiries and bookings will continue to be received and processed through the admin queue.
