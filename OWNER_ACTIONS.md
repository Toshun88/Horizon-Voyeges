# Horizon Voyages — Owner Actions & Commercial Integration Guide

This guide details the exact operational, legal, and technical actions required by the business owner to transition Horizon Voyages from Sandbox / Assisted Mode to full Production Integration across all transport domains in Bangladesh.

---

## 1. Bangladesh Railway (BR) Ticketing Integration

Currently, Horizon Voyages operates in **Assisted & Deep-link Mode** (`TRAIN_BOOKING_MODE=assisted`). To obtain live automated API access:

### Actions Required:
1. **Apply for Authorized Third-Party E-Ticketing Partner Status**:
   * **Authority**: Ministry of Railways & Bangladesh Railway Commercial Directorate, Rail Bhaban, Abdul Gani Road, Dhaka.
   * **System Operator**: Shohoz-Synesis-Vincen JV (contracted ticketing technology provider for BR).
   * **Application Requirements**:
     * Registered Bangladeshi Trade License and Certificate of Incorporation (Private Limited Company).
     * Bank Solvency Certificate and minimum operational security deposit / bank guarantee (as specified in BR Commercial Code).
     * Valid TIN and VAT Registration (BIN) with active tax return filings.
2. **API Access & Security Agreement**:
   * Execute the Master Services Agreement (MSA) with the authorized technology partner.
   * Provide static production IP addresses for whitelist authorization on BR API firewalls.
   * Integrate the OAuth2 Mutual-TLS client certificate provided by the partner.
3. **Switch Configuration**:
   * In `.env.production`, set:
     ```env
     TRAIN_BOOKING_MODE=api
     BANGLADESH_RAILWAY_API_URL=https://partner-api.eticket.railway.gov.bd/v1
     BANGLADESH_RAILWAY_CLIENT_ID=your_assigned_client_id
     BANGLADESH_RAILWAY_CLIENT_SECRET=your_assigned_client_secret
     ```
4. **Assisted Mode SOP (While Awaiting Approval)**:
   * Keep `TRAIN_BOOKING_MODE=assisted`.
   * Customers submit their journey details, NIDs, and contact info.
   * Admin staff view requests in `/admin` under **"Assisted Train Requests"**.
   * Staff secure tickets from the official BR counter or portal, enter the official PNR, and mark the order **"CONFIRMED"**, which automatically SMS-notifies the customer.

---

## 2. Inter-District Bus Operator Integrations

Horizon Voyages includes complete route data, seat maps, and pricing for Bangladesh's top operators (Green Line, Shohagh, Hanif, Shyamoli, Desh, Saintmartin, Ena, S.R Travels).

### Actions Required:
1. **Direct Operator Agreements / GDS Aggregator**:
   * Execute B2B ticketing agreements with major coach operators or connect to an authorized bus aggregator (e.g., Jatri API, BusBD B2B API, or Shohoz Bus Partner Gateway).
   * Agree on commission structures (typical industry commission: ৳40–৳100 per seat depending on AC / Non-AC class).
2. **Counter Print & Manifest Compliance**:
   * Ensure tickets issued through Horizon Voyages carry the standardized 10-digit PNR code accepted at bus terminal boarding counters (Sayedabad, Arambagh, Gabtoli, Mohakhali, Kalyanpur).
   * For sleeper and multi-axle coaches, verify passenger gender allocation rules (female-adjacent seat reservation rules enforced in `TransportSeat.genderRestriction`).
3. **Switch Configuration**:
   * In `.env.production`:
     ```env
     BUS_PROVIDER=direct-or-aggregator
     BUS_AGGREGATOR_API_KEY=your_key_here
     ```

---

## 3. River Vessels (BIWTA / Launch) Operations

Horizon Voyages supports Sadarghat river departures to Barishal, Bhola, Patuakhali, Chandpur, and Hatiya with verified vessel fleets (MV Manami, MV Sundarban 16, MV Parabat 12, MV Farhan 10, MV Karnaphuli 12).

### Actions Required:
1. **Launch Owners Association (Bangladesh Inland Water Transport Association)**:
   * Partner with launch operator offices at Sadarghat River Port Terminal (Dhaka) for digital cabin inventory quotas.
   * Finalize VIP Cabin, Double Deluxe AC, and Family Suite allocations per voyage.
2. **BIWTA Manifest Export Compliance**:
   * BIWTA safety regulations mandate passenger manifests for all night passenger vessels before casting off.
   * Use Horizon Voyages' built-in manifest exporter at `/api/launch/manifest?routeId=...&date=...` to print or email passenger lists with NID/phone records to the port master at Sadarghat Terminal.
3. **Severe Weather Contingency**:
   * BIWTA hoists river signal alerts (Signal 1 to 4). When Signal 2+ is raised, departures are suspended by river police.
   * Train customer support staff to use the 1-click **Refund/Reschedule** tool in the Admin dashboard.

---

## 4. Production Payment Gateway Onboarding

All payment providers (SSLCommerz, bKash Merchant, Nagad) are currently pre-configured for sandbox and test modes.

### Actions Required:
1. **SSLCommerz (Cards & Net Banking)**:
   * Submit Merchant Agreement, Bank Account details, and Trade License to SSL Wireless.
   * Upon KYC approval, replace sandbox credentials in `.env.production`:
     ```env
     SSLCOMMERZ_IS_LIVE=true
     SSLCOMMERZ_STORE_ID=your_production_store_id
     SSLCOMMERZ_STORE_PASSWORD=your_production_store_password
     ```
2. **bKash Merchant Checkout**:
   * Apply for bKash Merchant Account via bKash Corporate Sales.
   * Provide Webhook URL: `https://yourdomain.com/api/payment/bkash/callback`.
   * Update credentials in `.env.production`:
     ```env
     BKASH_BASE_URL=https://tokenized.pay.bka.sh/v1.2.0-beta
     BKASH_APP_KEY=your_prod_app_key
     BKASH_APP_SECRET=your_prod_app_secret
     BKASH_USERNAME=your_prod_username
     BKASH_PASSWORD=your_prod_password
     ```
3. **Nagad Direct Gateway**:
   * Submit Nagad Merchant Registration.
   * Generate 2048-bit RSA key pair, upload public key to Nagad merchant portal, and configure in `.env.production`:
     ```env
     NAGAD_MERCHANT_ID=your_nagad_merchant_id
     NAGAD_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n..."
     NAGAD_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n..."
     ```

---

## 5. Security & Verification Checklist Before Launch

- [ ] Set `APP_ENV=production` in `.env.production`.
- [ ] Set `ALLOW_DEMO_DATA=false` to suppress sample items.
- [ ] Ensure SQLite database (`dev.db`) is migrated or switched to PostgreSQL (`DATABASE_URL=postgresql://...`).
- [ ] Verify WhatsApp Support Link connects to company support desk (+8801675360022).
- [ ] Run `npm run check:budgets` to confirm JS bundle sizes remain under 170 KB for 4G performance.
- [ ] Run `npm test` to verify all 40+ automated tests pass without errors.

---

## 6. Offline Office Payments, Fiscal Invoicing & Ticketing Setup

1. **Horizon Voyages Gulshan Counter Operations**:
   - **Counter Location**: Level 4, Plot 12, Gulshan Avenue, Gulshan-1, Dhaka-1212.
   - **Hours**: Saturday to Thursday: 09:00 AM – 08:00 PM, Friday: 02:00 PM – 08:00 PM.
   - **Stationery & Equipment**:
     - Standard A4 laser printer for official E-Tickets, Property Vouchers, and Fiscal Invoices.
     - 80mm thermal receipt printer for counter passenger boarding slips.
     - Android / iPad tablet with camera dedicated to `/admin/scan` for boarding pass check-ins.
2. **Corporate Banking Setup**:
   - Verify active corporate accounts:
     - BRAC Bank PLC: Account `1501204859600001` (Routing: `060261735`)
     - The City Bank PLC: Account `1102938475001` (Routing: `225261890`)
     - Dutch-Bangla Bank PLC: Account `1161100034981` (Routing: `090261453`)
   - Run daily automated reconciliation via `/api/admin/reconciliation` to reconcile MFS (bKash/Nagad) settlements against bank ledger credits.
3. **Fiscal Year Invoicing**:
   - Ensure consecutive numbering (`INV-2026-00001`...) is maintained in `Invoice` table for NBR VAT audit compliance.
   - Use `/api/admin/finance/export?type=invoices` and `?type=ledger` for monthly VAT and financial reporting.

---

## 7. Authentication, Google OAuth, SMS Gateway & Security Setup

### 7.1 Google OAuth 2.0 Credentials
1. Navigate to [Google Cloud Console](https://console.cloud.google.com/) -> **APIs & Services** -> **Credentials**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Set **Authorized JavaScript origins**:
   - `http://localhost:3000` (development)
   - `https://horizonvoyages.com` (production)
4. Set **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://horizonvoyages.com/api/auth/google/callback`
5. Configure in `.env.production`:
   ```env
   GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your_client_secret
   ```

### 7.2 Bangladeshi SMS Gateway Integration (OTP & Alerts)
1. Register with a licensed BTRC SMS Gateway Aggregator (e.g. SMSNet24, Greenweb BD, Reve SMS, Metronet).
2. Obtain an approved **Masking Alpha Sender ID** (e.g. `HorizonOTA`) registered with BTRC.
3. Configure in `.env.production`:
   ```env
   SMS_PROVIDER=smsnet24
   SMS_API_KEY=your_production_sms_api_token
   SMS_SENDER_ID=HorizonOTA
   SMS_BASE_URL=https://api.smsnet24.com/v1/sms/send
   ```
4. Note on Development Mock OTP (`123456`):
   - Strict Rule 4 prevents `123456` in production or sandbox.
   - Every production phone signup/login dispatches a cryptographically random, rate-limited 6-digit OTP code with a 5-minute expiry.

### 7.3 Cloudflare Turnstile CAPTCHA (Bot Protection)
1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and navigate to **Turnstile**.
2. Add a widget for domain `horizonvoyages.com` (Widget Mode: Managed or Non-interactive).
3. Configure in `.env.production`:
   ```env
   TURNSTILE_SITE_KEY=your_turnstile_site_key
   TURNSTILE_SECRET_KEY=your_turnstile_secret_key
   NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_turnstile_site_key
   ```

### 7.4 Cryptographic Keys Generation & Key Rotation SOP
1. Generate `AUTH_SECRET` (HMAC master secret for edge session badges and token hashing):
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Generate `DATA_ENCRYPTION_KEY` (AES-256-GCM 32-byte key for traveler PII):
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Zero-Downtime Key Rotation SOP:
   - When rotating encryption keys, copy the old `DATA_ENCRYPTION_KEY` to `DATA_ENCRYPTION_KEY_PREVIOUS`.
   - Set the new key in `DATA_ENCRYPTION_KEY` and increment `DATA_ENCRYPTION_KEY_VERSION=2`.
   - The system automatically decrypts legacy records with `DATA_ENCRYPTION_KEY_PREVIOUS` and re-encrypts with version 2 upon user update.

### 7.5 Initial Admin & Staff User Accounts
Initial accounts have been seeded with cryptographically salted `scrypt` memory-hard hashes:
- **Admin**: `admin@horizonvoyages.com` (Role: `ADMIN`)
- **Staff**: `staff@horizonvoyages.com` (Role: `STAFF`)
- **B2B Agent**: `agent@horizonvoyages.com` (Role: `AGENT`)
- **Customer**: `traveler@horizonvoyages.com` (Role: `CUSTOMER`)

**Action for System Owner**:
1. Sign in to `/admin/login` using `admin@horizonvoyages.com` with the initial password configured during deployment.
2. Immediately configure RFC 6238 2FA (Authenticator app) and store backup recovery codes.
3. Enforce 2FA enrollment for all staff members before granting operational desk permissions.

---

## 8. Staff Counter POS & Branch Operations Setup

### 8.1 Hardware Configuration & Peripherals
1. **80mm Thermal Receipt Printer (ESC/POS)**:
   - **Recommended Models**: Epson TM-T88VI / TM-T20III, Rongta RP326, Xprinter XP-N160II, Citizen CT-S310II.
   - **Driver Configuration**:
     - Install official ESC/POS driver for Windows. Set paper width to `80mm (72mm printable)`, margins to `0mm`, and cutter options to `Auto Cut at Document End`.
     - In Chrome/Edge print settings: select the 80mm thermal printer, set Paper Size to `80mm x 297mm` (or Roll Paper), Margins to `None`, and uncheck `Headers and footers`.
   - **Kiosk Mode Direct Printing**:
     - For instant single-click printing without dialog delays, launch the browser with:
       ```bash
       chrome.exe --kiosk-printing --kiosk "https://horizonvoyages.com/counter"
       ```
2. **Cash Drawer (RJ11 / RJ12 Kick Pulse)**:
   - Standard 24V or 12V cash drawer connected directly into the thermal printer's DK (Drawer Kick) port via RJ11 cable.
   - In printer properties under "Device Settings" -> "Cash Drawer", configure: "Open Before Printing" or "Open After Printing" (pulse standard: `ESC p m t1 t2`).
3. **Barcode & QR Code Scanner**:
   - **Recommended Models**: Honeywell Voyager 1400g, Zebra DS2208, Netum NT-1228BL.
   - **Interface Mode**: Set scanner to standard **USB HID Keyboard Wedge Mode** with Carriage Return (Enter suffix `\r\n`).
   - Scans ticket barcodes / QR codes directly into `/counter` Lookup modal or `/admin/scan` without proprietary drivers.

### 8.2 Branch & Multi-Counter Management
1. **Branch Network**:
   - `BR-GULSHAN`: Gulshan-1 Flagship Branch, Dhaka (Level 4, Plot 12, Gulshan Avenue).
   - `BR-CHATTOGRAM`: Agrabad Commercial Area Branch, Chattogram.
   - `BR-AIRPORT`: Hazrat Shahjalal International Airport Terminal 2 Arrivals Desk, Kurmitola, Dhaka.
2. **Counter Assignment & Shift Isolation**:
   - `COUNTER-01`: Gulshan Counter 1 (Assigned to `staff@horizonvoyages.com`).
   - `COUNTER-02`: Gulshan Counter 2 (Walk-in & phone reservations).
   - `COUNTER-03`: Chattogram Main Desk.
   - **Isolation Rules**: A staff member can operate only one open shift at any time. A counter terminal can host only one active shift at any moment. Staff can inspect only their own shift transactions and drawer totals unless granted `ADMIN` or supervisor role.

### 8.3 Supervisor Approval Gates & Operational Thresholds
- **Closing Shift Cash Variance**: If counted drawer cash differs from calculated expected cash by $|variance| > \text{BDT } 500$, a supervisor 4-digit PIN is strictly required before shift closure.
- **Agent Discounts**: Staff can apply up to 5% promotional discount on walk-in bookings without authorization. Any discount exceeding 5% requires supervisor PIN entry.
- **Cash Refunds**: Refunds over ৳2,000 require supervisor PIN approval.
- **Sale Void Grace Window**: A counter sale can be voided within 15 minutes of issuance (for mistyped details or immediate passenger cancellation) with supervisor PIN and mandatory cancellation reason. After 15 minutes, standard stepped cancellation and refund rules apply.
- **Default PINs**:
  - Staff PIN: `1234` (`staff@horizonvoyages.com`)
  - Supervisor / Admin PIN: `9999` (`admin@horizonvoyages.com`)
  - PINs are cryptographically hashed using `scrypt` with per-user salt. Staff can rotate PINs in `/account` or `/admin/staff`.

### 8.4 Corporate B2B Credit Accounts
- **Seeded Corporate Accounts**:
  - `CORP-BRAC`: BRAC Enterprises (Credit Limit: ৳500,000; Balance: ৳125,000).
  - `CORP-SQUARE`: Square Group Ltd (Credit Limit: ৳1,000,000; Balance: ৳340,000).
- **Credit Sales Workflow**: At checkout, staff select "Corporate Credit Account", pick the approved enterprise, and enter the company purchase order or employee ID. The system checks available credit in real-time and debits the corporate balance.
- **Settlement Collection**: Cheque, bank transfer, or corporate pay order settlements are recorded at `/counter/reports` -> "Collect Corporate Credit", automatically replenishing the available credit limit.

### 8.5 Train Tickets Honesty Rule at Physical Counters
- Counter staff must strictly follow `TRAIN_BOOKING_MODE`. In `assisted` mode, the terminal issues an official **Booking Receipt** watermarked `"PENDING OFFICIAL ISSUANCE"` informing the passenger that the order is queued for Bangladesh Railway fulfillment. Staff must never generate or distribute any document imitating an official Bangladesh Railway ticket format.

---

## 9. Customer Support & CRM Production Integrations

### 9.1 Meta WhatsApp Business Cloud API Onboarding
1. **Create Meta Business Account & Developer App**:
   - Navigate to [developers.facebook.com](https://developers.facebook.com) -> **My Apps** -> **Create App** (Business type).
   - Add the **WhatsApp** product.
   - Link your official Horizon Voyages WhatsApp Business Account (WABA) and verify your corporate phone number (`+8801675360022`).
2. **Configure Webhook**:
   - In Meta App Dashboard -> **WhatsApp** -> **Configuration** -> **Webhook**:
     - **Callback URL**: `https://horizonvoyages.com/api/crm/inbox/webhook/whatsapp`
     - **Verify Token**: Set a secure token matching `WHATSAPP_VERIFY_TOKEN` in `.env.production`.
     - **Webhook Subscriptions**: Subscribe to `messages`, `message_deliveries`, and `message_reads`.
3. **Configure Environment Variables in `.env.production`**:
   ```env
   WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id
   WHATSAPP_ACCESS_TOKEN=your_permanent_system_user_token
   WHATSAPP_API_VERSION=v20.0
   WHATSAPP_VERIFY_TOKEN=your_webhook_verify_token
   ```
4. **Pre-Approve Notification Message Templates**:
   - In Meta WhatsApp Manager -> **Message Templates**, submit the following templates for approval:
     - `disruption_bulk_alert` (Utility category)
     - `canned_ticket_resolved` (Utility category)
     - `post_trip_survey` (Utility category)
     - `canned_refund_stepped` (Utility category)

### 9.2 BTRC-Licensed SMS Gateway Integration
1. **Aggregator Selection**:
   - Partner with an approved Bangladeshi aggregator (e.g. SMSNet24, Greenweb BD, Metronet).
2. **Masking Sender ID**:
   - Ensure the alpha sender ID `HorizonOTA` is registered and approved with the Bangladesh Telecommunication Regulatory Commission (BTRC).
3. **Configure in `.env.production`**:
   ```env
   SMS_PROVIDER=smsnet24
   SMS_API_KEY=your_production_sms_api_token
   SMS_SENDER_ID=HorizonOTA
   SMS_BASE_URL=https://api.smsnet24.com/v1/sms/send
   ```

### 9.3 Support Email Domain DNS & Inbound Routing
1. **Transactional Email Provider**:
   - Recommended: Resend, SendGrid, or AWS SES.
   - Configure in `.env.production`:
     ```env
     EMAIL_API_KEY=re_your_api_key_here
     EMAIL_FROM="Horizon Voyages Support <support@horizonvoyages.com>"
     ```
2. **DNS Records (Cloudflare / DNS Manager)**:
   - Add SPF: `v=spf1 include:resend.com ~all`
   - Add DKIM: Add the 3 CNAME records generated by your email provider.
   - Add DMARC: `v=DMARC1; p=reject; rua=mailto:dmarc@horizonvoyages.com;`

### 9.4 Staffing, Business Hours & SLA Policy Configuration
1. **Standard Operating Schedule**:
   - **Saturday to Thursday**: 09:00 AM – 09:00 PM (Asia/Dhaka GMT+6).
   - **Friday**: 02:00 PM – 09:00 PM (Asia/Dhaka GMT+6).
   - Out-of-hours messages automatically receive an away auto-acknowledgement.
2. **Staff Roster Initial Passwords & PINs**:
   - Support Agents must sign in with their corporate accounts (`staff@horizonvoyages.com`) and maintain active 2FA.
   - Supervisors have exclusive permission to authorize PII reveals, merge duplicate tickets, and issue full waiver refunds.

---

## 10. SSLCommerz Production Merchant Account & Channel Enablement

### 10.1 Live Merchant Agreement & KYC
1. **Submit KYC Documentation to SSLCommerz**:
   - Company Trade License (Travel Agency/Tour Operator category).
   - Certificate of Incorporation & Form XII / MoA (for Private Limited).
   - Tax Identification Number (e-TIN) and Value Added Tax Certificate (e-BIN / 13-digit BIN).
   - Official Corporate Bank Account Cheque Leaf (for daily automated BEFTN settlement).
   - Director/Signatory NID copy and passport photographs.
2. **Execute Merchant Services Agreement (MSA)**:
   - Negotiate tiered MDR (Merchant Discount Rate) for high-volume travel tickets (recommended target: 1.2%–1.5% for MFS; 1.5%–1.8% for Cards).

### 10.2 Channel Activation Checklist
Instruct your assigned SSLCommerz Key Account Manager (KAM) to activate the following payment sub-gateways on your Live Store ID:
- [ ] **bKash (MFS)**: Direct tokenized & web gateway enabled.
- [ ] **Nagad (MFS)**: Direct merchant payment enabled.
- [ ] **DBBL Rocket & Upay**: Enabled.
- [ ] **VISA & Mastercard (Domestic & International 3D Secure)**: Enabled with Two-Factor Authentication.
- [ ] **American Express (AMEX)**: Direct City Bank corporate merchant routing.
- [ ] **DBBL Nexus Card & NexusPay**: Enabled.
- [ ] **Internet Banking**: City Touch (City Bank), Astha (BRAC Bank), Skybanking (EBL), SCB Online.
- [ ] **EMI (Equal Monthly Installments)**: Enable 3, 6, 9, and 12-month tenure support with partner banks for package, flight, and hotel purchases exceeding BDT 5,000.

### 10.3 Production Firewall & IP Whitelisting
1. In the **SSLCommerz Merchant Panel** (`https://merchant.sslcommerz.com`) -> **IP Whitelist**, add your production server outbound public IP addresses.
2. Ensure outgoing HTTPS requests to `https://securepay.sslcommerz.com` (ports 80 and 443) are unrestricted by your server hosting firewall.

### 10.4 Webhook Callbacks Registration
Verify that the following exact production URLs are active and registered in the merchant portal:
- **Success URL**: `https://horizonvoyages.com/api/payments/sslcommerz/success`
- **Fail URL**: `https://horizonvoyages.com/api/payments/sslcommerz/fail`
- **Cancel URL**: `https://horizonvoyages.com/api/payments/sslcommerz/cancel`
- **IPN URL**: `https://horizonvoyages.com/api/payments/sslcommerz/ipn`

### 10.5 Production Environment Configuration
Once live credentials are provided by SSLCommerz, update `.env.production`:
```env
PAYMENT_PROVIDER=sslcommerz
SSLCOMMERZ_IS_LIVE=true
SSLCOMMERZ_STORE_ID=your_assigned_live_store_id
SSLCOMMERZ_STORE_PASSWORD=your_assigned_live_store_password
APP_BASE_URL=https://horizonvoyages.com
PAYMENT_CHANNELS_ENABLED=bkash,nagad,rocket,upay,visa,mastercard,amex,nexus,internet_banking,emi,sslcommerz
```

---

## 11. AI Travel Planner Production Integration & Cost Governance

The Horizon Voyages AI Travel Planner can operate in **Offline Mock Mode** (`AI_PROVIDER=mock`) with zero external API dependencies or in **Live Cloud AI Mode** (`AI_PROVIDER=gemini|anthropic|openai`).

### 11.1 Obtaining AI Provider Credentials

#### Option A: Google Gemini (Recommended for Production OTA)
1. Navigate to [Google AI Studio](https://aistudio.google.com/) and sign in with your corporate Google Cloud account.
2. Create a new API Key in a project with billing enabled.
3. Configure `GEMINI_MODEL=gemini-1.5-flash` for high throughput, low latency (sub-second streaming), and minimal token costs.
4. Set in `.env.production`:
   ```env
   AI_PLANNER_ENABLED=true
   AI_PROVIDER=gemini
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-1.5-flash
   ```

#### Option B: Anthropic Claude
1. Register at [Anthropic Console](https://console.anthropic.com/) and fund workspace credits.
2. Generate an API Key with restricted permissions.
3. Set in `.env.production`:
   ```env
   AI_PLANNER_ENABLED=true
   AI_PROVIDER=anthropic
   ANTHROPIC_API_KEY=your_anthropic_api_key_here
   ```

### 11.2 Monthly Budget Ceiling & Graceful Degradation
To prevent runaway LLM costs or denial-of-wallet incidents:
- Set `AI_MONTHLY_BUDGET_BDT=50000` (or your preferred ceiling in BDT).
- When the aggregate estimated spend in `PlannerUsage` reaches this cap, the platform automatically routes subsequent generation and chat requests to the zero-cost deterministic `MockProvider`.
- Users continue to receive authentic, grounded itineraries without disruption.

### 11.3 Automated Retention & Purge Cron
To comply with user privacy regulations and prevent SQLite / PostgreSQL database bloat:
1. Schedule a daily cron job (e.g. at 03:00 AM BST) calling:
   ```bash
   curl -X POST https://horizonvoyages.com/api/admin/ai-planner/cleanup \
     -H "Authorization: Bearer $CRON_SECRET"
   ```
2. This worker safely purges anonymous trip plans older than 24 hours and revokes expired share tokens.

### 11.4 Operations & Telemetry Monitoring
- Access the **AI Planner Command Center** at `https://horizonvoyages.com/admin/ai-planner`.
- Monitor prompt tokens, completion tokens, estimated spend in BDT, feedback ratings (1–5 stars), and review flagged low-rated plans for continuous improvement.





