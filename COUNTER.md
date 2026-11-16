# Horizon Voyages — Staff Counter System (POS) Operations & Architecture Guide

This manual documents the operational workflows, hardware setup, security permissions, financial controls, and architectural design for the **Horizon Voyages Staff Counter System** located at `/counter` and `/counter/reports`.

---

## 1. System Overview

The Staff Counter System is a high-speed, keyboard-first Point of Sale (POS) designed for counter agents and ticketing officers across Horizon Voyages physical branches (e.g. Gulshan Flagship, Chattogram Agrabad, Airport Terminal 1 Desk).

### Non-Negotiable Operational Principles
1. **Unified Concurrency & Inventory**: Counter sales consume the exact same booking engines, seat locking mechanisms, and business rules (`TransportSeat`, `SeatLock`, `TransportRule`) as the web portal. Double-booking between walk-in counter sales and website customers is mathematically blocked.
2. **Train Honesty Rule**: Train ticket issuance honors `TRAIN_BOOKING_MODE`. In `assisted` mode, it prints an official **Booking Receipt** watermarked *"PENDING OFFICIAL ISSUANCE"*; never an imitation Bangladesh Railway ticket.
3. **Double-Entry Financial Accounting**: Every money movement (opening float, cash sales, change, cash drops, refunds, voids, corrections) creates balanced debit/credit records in `LedgerEntry`. Records are immutable; corrections require approved reversal entries.
4. **Server-Side Isolation**: Counter agents are restricted strictly to their assigned branch and active shift. Cross-counter or cross-shift cash inspection requires `ADMIN` or supervisor credentials.
5. **Hardware Agnostic Standards**: Thermal printing (80mm) and laser printing (A4) utilize browser `@media print` CSS engines with ESC/POS command string export fallbacks. Barcode scanners operate via standard keyboard wedge events.

---

## 2. Shift Lifecycle & Cash Drawer Operations

### 2.1 Shift Opening Workflow
1. **Access**: Staff navigates to `/counter`. If no shift is open, the **Open Shift Modal** automatically blocks the terminal.
2. **Terminal Selection**: Staff selects their assigned physical counter (e.g., `COUNTER-01`).
3. **Physical Float Counting**: Staff counts physical cash notes and coins in the cash drawer:
   - Denominations: ৳1,000, ৳500, ৳200, ৳100, ৳50, ৳20, ৳10, ৳5, ৳2, ৳1.
   - The system calculates the exact total opening cash in integer paisa.
4. **Previous Shift Variance Gate**:
   - If the opening cash differs from the previous shift's counted closing cash on that counter, the system triggers the **Supervisor Approval Gate**.
   - A supervisor must enter their 4-digit PIN to authorize the float variance.
5. **Ledger Record**: A `FLOAT_IN` entry is recorded in `CashEntry` and posted to `LedgerEntry` (Debit `CASH_DRAWER`, Credit `BRANCH_SAFE`).

### 2.2 Active Shift Operations
- **Live Drawer Position**: The top bar displays live drawer cash position:
  $$\text{Drawer Cash} = \text{Opening Float} + \text{Cash Sales} + \text{Float In} - \text{Cash Refunds} - \text{Cash Drops}$$
- **Fast Lock Screen**: Staff can lock the terminal with one click or let it auto-lock after 5 minutes of inactivity. Quick 4-digit numeric PIN unlocks the desk without re-entering passwords or 2FA.
- **Seat Lock Countdown**: Active seat holds display a synchronized 5-minute countdown timer.

### 2.3 Shift Closing Workflow
1. **Pre-Close Check**: The system validates that there are zero unfinished draft bookings or active seat holds belonging to the staff member. A shift cannot be closed with unresolved holds.
2. **Physical Closing Count**: Staff enters the closing denomination breakdown for notes and coins.
3. **Expected vs. Counted Math**:
   - $\text{Variance} = \text{Counted Cash} - \text{Expected Cash}$.
4. **Variance Enforcement**:
   - If $\text{Variance} \ne 0$: A detailed explanation reason is **mandatory**.
   - If $|\text{Variance}| > \text{BDT } 500$ (50,000 paisa): **Supervisor Sign-off PIN** is mandatory.
5. **Report & Handover**: Shift status changes to `CLOSED`, and an official **Shift Summary & EOD Report** is generated for printing.

---

## 3. Fast Sales Interface & Keyboard Shortcuts

The POS terminal supports full keyboard navigation for sub-60-second walk-in ticket sales:

| Key | Action | Description |
| :---: | :---: | :--- |
| **F1** | Select Bus | Switches to Inter-District Bus vertical |
| **F2** | Select Launch | Switches to Inland River Vessel / Launch vertical |
| **F3** | Select Train | Switches to Bangladesh Railway Intercity Train vertical |
| **F4** | Select Flight | Switches to Domestic & International Flights |
| **F5** | Select Hotel | Switches to Hotels & Resorts directory |
| **F6** | Select Package | Switches to Holiday Tour Packages |
| **F7** | Lookup & Refund | Opens Booking Search, Reprint & Cancellation modal |
| **F8** | Close Shift | Opens Shift Reconciliation & Cash Drawer Close modal |
| **Enter** | Complete Sale | Triggers sale completion, tender capture, and printing |

### Customer Capture
- Enter passenger mobile phone number (`017...`).
- The system checks both `WalkInCustomer` and registered `User` profiles in real time.
- If existing: autofills passenger name, email, loyalty points, and saved travelers.
- If new: automatically creates an auditable walk-in profile upon sale completion.

### Pricing, Counter Service Fee & Discount Authorizations
- **Base Fare**: Retrieved from live operator/timetable schedule.
- **Counter Service Charge**: Configurable fee (default ৳50 domestic).
- **Special Discount**: Staff can input discounts. If discount exceeds 5% of base fare, a supervisor authorization PIN is required.

---

## 4. Payment Tender & Processing

| Tender Method | Workflow |
| :--- | :--- |
| **CASH** | Input tendered cash or click quick buttons (+৳500, +৳1000, Exact). Exact change due is computed in integer paisa with optimal denomination dispensing guidance. |
| **BKASH_QR / NAGAD_QR** | Display merchant payment QR code or prompt customer for wallet transaction ID (TrxID). |
| **CARD_POS** | Swiped on merchant POS terminal; input 6-digit bank approval code / RRN and card last 4 digits. |
| **BANK_TRANSFER** | Input corporate bank deposit slip voucher number. |
| **SPLIT** | Split tender between cash and electronic payment (e.g. ৳1,000 Cash + ৳1,500 bKash). |
| **CREDIT (Corporate / B2B)** | Select corporate account (e.g. BRAC, Square). Verifies available credit limit, deducts balance, and generates invoice. |

---

## 5. Printing Architecture

The counter printing engine supports two distinct operational modes:

### 5.1 80mm Thermal Receipt Slip
- Designed for thermal receipt printers (Epson TM-T88, Star Micronics, Rongta, Xprinter).
- Clean monospaced receipt typography with PNR barcode/QR, passenger names, coach/cabin tier, seat numbers, fare breakdown, tendered cash, change due, and operator contact.
- CSS `@media print` rules ensure zero margin overflow.

### 5.2 A4 Full Laser Document
- Full-page layout for corporate bookings, flight vouchers, and fiscal VAT compliance.
- Includes CAAB / BIWTA licensing details, Terms of Carriage, and QR security code.

### 5.3 Duplicate Reprinting
- Every reprint requires a mandatory explanation reason (e.g. *"Thermal paper jam"* or *"Passenger lost slip"*).
- The document is permanently stamped with a prominent **"DUPLICATE COPY"** watermark.
- The reprint count is incremented in `CounterSale` and recorded in `AuditLog`.

---

## 6. Cancellations, Stepped Refunds & Voids

### 6.1 Stepped Cancellation Schedule (BRTA / Railway Rules)
- **> 48 Hours before departure**: 10% deduction.
- **24 to 48 Hours before departure**: 25% deduction.
- **12 to 24 Hours before departure**: 50% deduction.
- **< 12 Hours before departure**: 100% non-refundable.

### 6.2 Refund Tender & Approvals
- Staff can disburse refunds in **Cash** (from active drawer), **Original MFS/Card**, or **Customer Credit Wallet**.
- If refund amount exceeds ৳2,000, a **Supervisor Approval PIN** is mandatory.
- Reverses ticket status to `VOIDED`, issues sequential Credit Note (`CN-YYYYMM-XXXX`), and generates printable credit voucher with watermark `"REFUNDED"`.

### 6.3 Immediate Sale Void (15-Minute Grace Period)
- Allows counter staff to void an accidental sale within 15 minutes of issuance (e.g. typo in customer name).
- Requires supervisor PIN. Reverses seat holds, restores drawer cash, and marks booking `CANCELLED`.

---

## 7. Hardware & Peripheral Setup

1. **Barcode / QR Scanner**:
   - Plug-and-play USB or Bluetooth scanner operating in **HID Keyboard Wedge** mode.
   - Scan directly into the Search input on `/counter` or the Boarding Check-in scanner at `/counter/scan`.
2. **80mm Thermal Printer**:
   - Set browser paper size to `80mm x Receipt` (or `3.14 in x 11.0 in`).
   - Margins: `None`.
   - Enable `Background graphics` in Chrome / Edge print settings.
3. **Electronic Cash Drawer**:
   - Connected via RJ11/RJ12 drawer kick port to the thermal printer.
   - Configured in printer driver to trigger kick-drawer pulse on print.

---

## 8. Daily Closing & Audit Reports (`/counter/reports`)

Counter managers can access `/counter/reports` to inspect:
- **Daily Performance**: Gross sales, net revenue, refunds, cash in hand vs electronic tender.
- **Shift Reconciliations**: Complete history of every shift, opening floats, expected cash, counted cash, and variance reasons.
- **Corporate Credit Collection**: Record incoming corporate bank transfers to settle outstanding B2B credit balances.
- **Security Audit Trail**: Searchable log of every reprint, void, price override, and cash adjustment with supervisor identity.
- **CSV / Excel Export**: One-click download of daily transactions for NBR VAT audits and general ledger reconciliation.
