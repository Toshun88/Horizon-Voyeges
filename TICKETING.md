# Horizon Voyages — Unified Multi-Product Ticketing & Voucher System

## 1. Architectural Overview
The Horizon Voyages ticketing engine (`services/ticketing/documentGenerator.ts`) produces verifiable, audit-compliant documents for every product across the platform: **Bus, Launch, Train, Flight, Hotel, Package, Visa, and Custom Services**.

```
                       [ Confirmed Payment / Booking ]
                                      │
                                      ▼
                       [ Document Generator Engine ]
                                      │
   ┌───────────────┬──────────────────┼──────────────────┬─────────────────┐
   ▼               ▼                  ▼                  ▼                 ▼
[BUS TICKET] [LAUNCH TICKET]    [TRAIN DOCUMENT]   [FLIGHT TICKET]  [HOTEL VOUCHER]
Hanif, Ena,  MV Sundarban-10,   Assisted: RECEIPT  IATA E-Ticket    Sayeman Resort,
Green Line   MV Manami          API: BR E-Ticket   Biman, US-Bangla Westin Dhaka
   │               │                  │                  │                 │
   └───────────────┴──────────────────┼──────────────────┴─────────────────┘
                                      │
                                      ▼
                        [ Digital Document Output ]
                        ├── Sequential Fiscal Invoice (`INV-YYYY-XXXXX`)
                        ├── Payment Receipt (`REC-YYYY-XXXXX`)
                        ├── Credit Note on Refund (`CN-YYYY-XXXXX`)
                        ├── 256-bit AES QR Verification (`/verify/[code]`)
                        └── Staff Boarding Scanner (`/admin/scan`)
```

---

## 2. Product Document Specifications

| Product | Document Type | Issuer Type | Issuer Authority | Watermark / Status |
| :--- | :--- | :--- | :--- | :--- |
| **Bus** | `TICKET` | `OPERATOR_ISSUED` | Bus Operator (e.g. *Hanif, Green Line, Shohagh*) | Clean / `ISSUED` |
| **Launch** | `TICKET` | `OPERATOR_ISSUED` | Vessel Operator (e.g. *MV Sundarban-10, MV Manami*) | Clean / `ISSUED` |
| **Train (Assisted)** | `RECEIPT` | `ASSISTED_RECEIPT` | Bangladesh Railway (Assisted Concierge) | `PENDING OFFICIAL ISSUANCE` |
| **Train (API)** | `TICKET` | `OPERATOR_ISSUED` | Bangladesh Railway (`eticket.railway.gov.bd`) | Clean / `ISSUED` |
| **Flight** | `TICKET` | `OPERATOR_ISSUED` | Airline GDS (*Biman, US-Bangla, Air Astra*) | Clean / `ISSUED` |
| **Hotel** | `VOUCHER` | `SUPPLIER_VOUCHER`| Property (*Sayeman Beach Resort, Westin*) | Clean / `ISSUED` |
| **Package** | `VOUCHER` | `AGENCY_CONFIRMATION`| Horizon Voyages Tour Operations | Clean / `ISSUED` |
| **Visa** | `RECEIPT` | `AGENCY_CONFIRMATION`| Horizon Voyages Visa Concierge | Clean / `ISSUED` |

---

## 3. Bangladesh Railway Honesty Rule
To ensure strict regulatory and consumer trust:
1. **Assisted Mode (`TRAIN_BOOKING_MODE=assisted`):**
   - The document generated upon payment is strictly titled **"Booking Receipt"**.
   - Carries a prominent watermark: **`PENDING OFFICIAL ISSUANCE`**.
   - States: *"Booking Receipt & Concierge Request. Official Bangladesh Railway ticket will be issued by authorized agent."*
   - Once staff confirms issuance and enters the official railway PNR in the Admin Queue (`/admin`), the ticket updates to `ISSUED` and the watermark is cleared.
2. **API Mode (`TRAIN_BOOKING_MODE=api`):**
   - Displays authorized ticket data received directly from the railway provider API.
3. **Deeplink Mode (`TRAIN_BOOKING_MODE=deeplink`):**
   - Directs users to the official Bangladesh Railway e-ticket portal (`eticket.railway.gov.bd`) with no ticket issuance on this site.

---

## 4. Verification & Security Protocol
Every ticket and voucher generated receives:
- **Verification Code:** 8-character high-entropy alphanumeric hex string (`HV-XXXXXXXX`).
- **QR Code Link:** Resolves to `/verify/[code]`.
- **Public Verification Endpoint (`/verify/[code]`):**
  - Confirms authenticity against the central database.
  - Displays document type, operator name, issue timestamp, and status.
  - **Zero PII Exposure:** Masked names (e.g. `T***r A***d`), masked reference (`HV-****10`), and complete redaction of NID, passport, phone numbers, and payment cards.

---

## 5. Staff Gate Scanner (`/admin/scan`)
- Dedicated check-in tool for gate agents, bus counter staff, and river vessel boarding officers.
- **Single-Use Check-In:** Scans QR code or enters code to mark ticket `CHECKED_IN` with timestamp and agent ID.
- **Duplicate Entry Warning:** If a ticket is scanned a second time, immediately raises a high-priority red alert:
  > **DUPLICATE BOARDING WARNING:** Ticket was already checked in at 08:42 AM by Agent Kamal Hossain!

---

## 6. Print & Multi-Channel Delivery
- **Standard A4 Layout:** Optimized via `@media print` CSS for standard desktop printer output.
- **80mm Thermal Receipt Mode:** Narrow POS format for counter point-of-sale printers.
- **WhatsApp Concierge Link:** Instant WhatsApp dispatch link pre-configured to `+8801675360022`.
- **Calendar Synchronization:** `.ics` file generation for Apple Calendar, Google Calendar, and Outlook.
