# Horizon Voyages — Customer Support & CRM System (`SUPPORT_CRM.md`)

## 1. Executive Summary & Brand Purpose

The **Horizon Voyages Customer Support & CRM System** provides branch staff, customer support agents, and sales executives with a modern, enterprise-grade suite of tools to manage omnichannel communications, support cases, tour package opportunities, and transport schedule disruptions across Bangladesh.

Built upon strict travel-industry compliance rules, the system enforces:
1. **Privacy & Field Masking (Non-Negotiable Rule 1)**: NID, Passport, Phone, and Email are masked by default (`329*******`, `A1****26`). Revealing PII requires explicit role permission and mandatory reason logging in `AuditLog`.
2. **Zero Fabricated Ratings (Non-Negotiable Rule 2)**: All CSAT (1–5 stars) and NPS (-100 to +100) scores are derived exclusively from authentic `SurveyResponse` records submitted by real travelers.
3. **Strict Consent Enforcement (Non-Negotiable Rule 3)**: Marketing campaigns require recorded consent (`consentMarketing === true`). Every broadcast message includes a cryptographic 1-click unsubscribe token (`/unsubscribe?token=...`), with automatic quiet hours enforcement (21:00 to 09:00 Bangladesh Standard Time).
4. **Validated Third-Party Adapters (Non-Negotiable Rule 4)**: WhatsApp Business Cloud API, SMS Gateway, and Transactional Email integrations run through typed adapters with automatic mock fallbacks for development.
5. **Audited Travel Logic Invariance (Non-Negotiable Rule 5)**: Quote-to-booking conversions, cancellations, and waiver refunds route exclusively through existing audited travel engine services (`Booking`, `Payment`, `Refund`).

---

## 2. Omnichannel Support Inbox (`/admin/support/inbox`)

The Omnichannel Inbox consolidates customer enquiries across all primary communication channels in Bangladesh into one shared desk:

| Channel | Inbound Source | Outbound Dispatcher | Features |
| :--- | :--- | :--- | :--- |
| **WhatsApp Business** | Meta Cloud Webhook (`/api/crm/inbox/webhook/whatsapp`) | `WhatsAppAdapter.sendMessage` | Direct mobile chat, travel alert broadcasting, media attachments |
| **Live Web Chat** | On-site widget & `/contact` form | Live WebSocket / Server-Sent Events | Instant website visitor assistance & PNR lookups |
| **Transactional Email** | Inbound MX / Webhook (`support@horizonvoyages.com`) | `EmailAdapter.sendEmail` | HTML confirmations, itinerary attachments, formal responses |
| **SMS Gateway** | BTRC Aggregator webhook (`SMSNet24`) | `SmsAdapter.sendSms` | High-urgency departure alerts, PNR dispatch, OTP verification |
| **Phone Call Logs** | Agent manual entry & PBX adapter | `TelephonyAdapter.logCall` | Call duration tracking, caller outcome tagging, follow-up scheduling |

### Core Inbox Capabilities:
- **Identity Auto-Resolution**: Automatically matches incoming phone numbers or emails to existing `Customer` records and associates active `Booking` PNRs.
- **Dual-Mode Composer**: Switch seamlessly between sending a public message to the customer (via their preferred channel) or recording an **Internal Note** (amber styling, visible only to team members).
- **Bilingual Canned Replies**: One-click insertion of English and Bengali (বাংলা) response templates with dynamic mustache variable interpolation (`{{customer_name}}`, `{{booking_ref}}`, `{{pnr}}`, `{{service_title}}`).
- **Out-of-Hours Auto-Responder**: Automatically detects messages arriving outside Dhaka business hours (09:00–21:00 BST) and dispatches polite office schedule acknowledgements.

---

## 3. Support Tickets & SLA Engine (`/admin/support/tickets`)

Every service request, change, refund enquiry, or complaint is tracked through a structured ticket lifecycle with SLA timers:

### 3.1 Ticket Lifecycle
```mermaid
stateDiagram-v2
    [*] --> NEW: Case Created
    NEW --> OPEN: Agent Acknowledged
    OPEN --> WAITING_ON_CUSTOMER: Clarification Requested
    OPEN --> WAITING_ON_SUPPLIER: Operator / Airline Inquiry
    WAITING_ON_CUSTOMER --> OPEN: Customer Replied
    WAITING_ON_SUPPLIER --> OPEN: Operator Feeds Update
    OPEN --> RESOLVED: Resolution Provided (Mandatory Note)
    RESOLVED --> CLOSED: Case Verified & Concluded
```

### 3.2 Ticket Categories & SLA Deadlines (Dhaka Standard Time)
SLA timers calculate deadlines strictly within official operating hours: **Saturday to Thursday 09:00–21:00 BST**, **Friday 14:00–21:00 BST**.

| Category | Priority | First Response SLA | Resolution SLA | Auto-Escalation |
| :--- | :--- | :--- | :--- | :--- |
| **CANCELLATION_REFUND** | `URGENT` | 15 Minutes | 2 Hours | Escalates to Finance Supervisor |
| **SCHEDULE_CHANGE_DISRUPTION**| `URGENT` | 15 Minutes | 2 Hours | Dispatches bulk SMS/WA alerts |
| **PAYMENT_PROBLEM** | `HIGH` | 30 Minutes | 3 Hours | Triggers MFS transaction audit |
| **BOOKING_CHANGE** | `HIGH` | 30 Minutes | 4 Hours | Checks seat occupancy & coach layout |
| **TICKET_ISSUE** | `MEDIUM` | 60 Minutes | 8 Hours | Re-issues ticket document with QR |
| **VISA_QUERY** | `LOW` | 120 Minutes | 24 Hours | Links embassy checklist & forms |
| **COMPLAINT** | `HIGH` | 30 Minutes | 6 Hours | Senior Concierge QA review |
| **CORPORATE_ENQUIRY** | `HIGH` | 15 Minutes | 3 Hours | Assigns B2B Corporate Desk |
| **GENERAL** | `LOW` | 120 Minutes | 24 Hours | Knowledge Base FAQ routing |

---

## 4. Customer Self-Service Help Centre

Horizon Voyages provides three dedicated self-service portals to reduce agent friction:

1. **Public Knowledge Base (`/help`)**:
   - Categorized and searchable articles in English and বাংলা.
   - Detailed coverage of BRTA intercity bus refund schedules (10%, 25%, 50%), Bangladesh Railway e-ticketing rules, BIWTA launch cabin selection, and MFS payment instructions.
2. **"My Requests" Case Tracker (`/help/requests`)**:
   - Passenger status lookup using Ticket Number (`TCK-2026-0001`) or Booking PNR (`HV-XXXX`) plus phone verification.
   - Displays real-time status badges, resolution summaries, and official operator notes.
   - Integrated CSAT rating form (1–5 stars) and feedback text collection upon ticket resolution.
3. **Operational Status Page (`/help/status`)**:
   - Live health dashboard for Bangladesh Railway, BRTA bus terminals, BIWTA Sadarghat river alerts (River Signal 1 to 4), domestic flight networks, and MFS payment gateways.

---

## 5. 360-Degree Customer Dossier (`/admin/crm/customers/[id]`)

A centralized, unified profile aggregating every interaction for each traveler:
- **Lifetime Value (LTV)**: Real-time calculation of total confirmed spend (in BDT) and completed journeys.
- **Audited PII Unmasking**:
  - By default, National ID is displayed as `329*******` and Passport as `A1****26`.
  - Clicking "Reveal Full PII" requires entering a mandatory business justification (minimum 5 characters).
  - Every reveal action creates an immutable `PII_ACCESS` entry in `AuditLog` recording the officer's name, timestamp, and IP address.
- **Cross-Vertical Booking Timeline**: View trips across Flights, Hotels, Intercity Buses, River Launches, Trains, Holiday Packages, and Visas.
- **Quick Action Bar**:
  - Resend verified e-ticket or voucher.
  - Send direct payment link for pending bookings.
  - Initiate stepped cancellation refund.
  - Schedule follow-up tasks with due dates.

---

## 6. Sales CRM Pipeline & Quotations (`/admin/crm/pipeline` & `/admin/crm/quotes`)

Designed for custom holiday itineraries, corporate conferences, group tours, and Umrah packages:

1. **Kanban Pipeline Stages**:
   - `NEW` -> `CONTACTED` -> `QUOTE_SENT` -> `NEGOTIATION` -> `WON` -> `LOST`.
   - Lead capture from web package enquiry forms, corporate travel requests, and WhatsApp chats.
   - Mandatory win/loss reason capture when closing deals.
2. **Interactive Quote Builder**:
   - Multi-day itinerary builder (Day 1, Day 2, Day 3...).
   - Inclusions and exclusions itemization.
   - Exact integer paisa calculation (subtotal, tax/VAT, promotional discounts).
   - Printable branded PDF-ready quotation sheet with Horizon Voyages CAAB license (`CAAB AT/3891/2024`), IATA code (`42-3 9102 4`), and corporate BRAC Bank deposit details.
   - 1-Click **"Convert to Booking"**: Creates official confirmed `Booking`, registers `BookingItem`, locks inventory, and updates customer lifetime value.

---

## 7. Disruption Management & 100% Waiver Refunds (`/admin/support/disruptions`)

When transport schedules are impacted by weather or mechanical issues (e.g. dense winter fog on railway corridors, BIWTA river signal 2+ launch suspensions, or flight weather diversions):
1. **Identify Affected Bookings**: Automatically filters all confirmed reservations matching the affected service, operator, and date.
2. **Bulk Personalized Broadcasting**: Sends simultaneous WhatsApp and SMS alerts to all passengers with personalized PNR references and support ticket numbers.
3. **Automated Ticket Creation**: Opens grouped priority `SCHEDULE_CHANGE_DISRUPTION` tickets assigned to the support team.
4. **100% Full Waiver Refunds**: Provides a 1-click waiver refund action that returns 100% of the passenger's fare with zero cancellation deduction.

---

## 8. Real Service Quality Analytics (`/admin/support/analytics`)

Strictly adheres to **Non-Negotiable Rule 2 (Zero Fabricated Metrics)**:
- **CSAT Percentage**: $\frac{\text{Count of 4 and 5 Star Ratings}}{\text{Total Ratings}} \times 100$
- **Net Promoter Score (NPS)**: $\% \text{Promoters (9-10)} - \% \text{Detractors (0-6)}$
- **SLA Breach Rate**: Percentage of tickets exceeding first-response or resolution deadlines.
- **Omnichannel Inflow Breakdown**: Volume distribution across WhatsApp, Web Chat, Email, SMS, and Phone calls.
- **CSV Data Exporter**: Instant export for tickets, customer rosters, and audit trails.
