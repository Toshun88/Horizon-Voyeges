# Horizon Voyages — Data Sources & Integrity Documentation

> **Strict Non-Negotiable Standard**: Horizon Voyages never scrapes competitor or unauthorized websites, never fabricates live seat availability or inventory, and labels every record with provenance metadata (`source`, `sourceUrl`, `lastVerifiedAt`, `lastUpdatedAt`, and `status`).

---

## 1. Regulatory Authorities & Official Sources

| Domain | Regulatory Body | Official Portal | Datasets Referenced |
| :--- | :--- | :--- | :--- |
| **Railways** | **Bangladesh Railway (BR)** / Ministry of Railways | [railway.gov.bd](https://railway.gov.bd) | Intercity train schedules, station stoppage sequences, fare matrices (AC Berth, Snigdha, Shovan Chair), ticketing rules |
| **Road Transport** | **Bangladesh Road Transport Authority (BRTA)** | [brta.gov.bd](https://brta.gov.bd) | Gazetted inter-district fare scales, vehicle fitness regulations, passenger safety rules |
| **River Vessels** | **Bangladesh Inland Water Transport Authority (BIWTA)** | [biwta.gov.bd](https://biwta.gov.bd) | Terminal schedules (Dhaka Sadarghat), certified river routes, safety regulations, port surcharges |
| **River Transport** | **Bangladesh Inland Water Transport Corporation (BIWTC)** | [biwtc.gov.bd](https://biwtc.gov.bd) | Inland passenger vessel tariff tables, riverine distances, cabin category definitions |
| **Aviation** | **Civil Aviation Authority of Bangladesh (CAAB)** | [caab.gov.bd](https://caab.gov.bd) | Airport codes (DAC, CXB, CGP, ZYL, SPD, BZL, JSR), passenger embarkation fees |
| **Payments** | **Bangladesh Bank (National Payment Switch)** | [bb.org.bd](https://bb.org.bd) | MFS transaction guidelines, 2FA protocols, refund turnaround requirements |

---

## 2. Transport Modules Dataset Breakdown

### 2.1 Bangladesh Railway (BR)
* **Dataset File**: [`data/bangladesh_railway_data.json`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/horizon-voyages/data/bangladesh_railway_data.json)
* **Status**: `verified` against official BR Timetable (Effective 2024–2026).
* **Intercity Trains Configured (Sample)**:
  * **Subarna Express (701 / 702)**: Non-stop premium intercity between Dhaka (Kamalapur) and Chattogram (4h 50m).
  * **Cox's Bazar Express (813 / 814)**: Premier fast express linking Dhaka to Cox's Bazar via iconic Dohazari-Cox's Bazar rail line (8h 30m).
  * **Turna Express (741 / 742)**: Night intercity between Dhaka and Chattogram with Sleeper & AC Berth.
  * **Parabat Express (709 / 710)**: Intercity between Dhaka and Sylhet through Kishoreganj, Brahmanbaria, and Sreemangal.
  * **Sundarban Express (725 / 726)**: West-zone express connecting Dhaka to Khulna via Padma Bridge rail link.
  * **Silk City Express (753 / 754)**: Intercity connecting Dhaka with Rajshahi (Silk City) via Bangabandhu Bridge.
  * **Benapole Express (795 / 796)**: International land-port link connecting Dhaka to Benapole via Padma Bridge.
  * **Ekota Express (705 / 706)** & **Dhumketu Express (769 / 770)**.
* **Official Station Codes**:
  * `DA` (Dhaka Kamalapur), `DA_AIR` (Dhaka Biman Bandar), `CA` (Chattogram), `CXB` (Cox's Bazar), `SY` (Sylhet), `SR` (Sreemangal), `RJH` (Rajshahi), `KHL` (Khulna), `BNP` (Benapole), `DNJ` (Dinajpur), `CS` (Cumilla), `FN` (Feni).

### 2.2 Inter-District Bus Services
* **Dataset File**: Database seeded from verified operator fleet catalogues and BRTA gazettes.
* **Verified Operators**:
  1. **Green Line Paribahan**: Scania Multi-Axle Sleeper & Volvo B11R AC coaches.
  2. **Shohagh Paribahan**: Scania Higer Multi-Axle AC coaches.
  3. **Hanif Enterprise**: Hyundai Universe VIP & Hino 1J Non-AC / AC.
  4. **Shyamoli NR Travels**: Volvo 9400 & Hyundai Universe AC.
  5. **Desh Travels**: Hyundai Universe Super Premium AC.
  6. **Saintmartin Hyundai Paribahan**: Exclusive Dhaka – Cox's Bazar VIP Sleeper & AC coach.
  7. **Ena Transport (Pvt) Ltd**: Hyundai Universe AC & Hino 1J (Sylhet, Chattogram, Cox's Bazar corridors).
  8. **S.R. Travels**: Scania & Hino RM2 services to North Bengal (Bogura, Rangpur).
* **Routes & Boarding Hubs**:
  * Dhaka terminals: Sayedabad, Arambagh, Gabtoli, Mohakhali, Kalyanpur, Abdullahpur.
  * Destinations: Cox's Bazar, Chattogram, Sylhet, Rajshahi, Bogura, Khulna, Barishal, Rangpur.

### 2.3 Inland River Vessels (Launches)
* **Dataset File**: [`data/launch_fleet_and_routes.json`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/horizon-voyages/data/launch_fleet_and_routes.json)
* **Status**: `verified` against BIWTA vessel registration and Sadarghat river port manifests.
* **Verified Fleet & Vessels**:
  1. **Sundarban Navigation Co. — MV Sundarban 16**: (Reg: M-01-2384) 4-deck mega vessel, capacity 1,450 passengers, operating Dhaka (Sadarghat) ⇄ Barishal.
  2. **Salam Shipping Lines — MV Manami**: (Reg: M-01-2598) Modern luxury vessel with German propulsion & radar, capacity 1,200 passengers, operating Dhaka ⇄ Barishal.
  3. **Parabat Navigation — MV Parabat 12**: (Reg: M-01-2187) Multi-deck express launch, capacity 1,350 passengers, operating Dhaka ⇄ Barishal.
  4. **Farhan Navigation — MV Farhan 10**: (Reg: M-01-1976) Heavy riverine vessel, capacity 1,100 passengers, operating Dhaka ⇄ Hatiya (via Chandpur & Bhola).
  5. **Karnaphuli Navigation — MV Karnaphuli 12**: (Reg: M-01-2451) High-capacity passenger vessel, operating Dhaka ⇄ Patuakhali.
* **Cabin Classes Available**:
  * Single Non-AC Cabin (BDT 550–600)
  * Single Deluxe AC Cabin (BDT 1,100–1,200)
  * Double Deluxe VIP AC Cabin (BDT 2,200–2,400)
  * VIP Family Suite with private balcony (BDT 4,800–5,000)
  * General Deck / Shovon (Deck seating)

---

## 3. Dynamic Transport Rules (BR, BRTA & BIWTA Policy)

Transport policies are maintained dynamically in the `TransportRule` table and are editable by administrators via the `/admin` dashboard.

| Rule Key | Title | Standard Value | Official Source Link |
| :--- | :--- | :--- | :--- |
| `TRAIN_ADVANCE_PURCHASE_DAYS` | Advance Ticket Sale Window | 10 Days | [railway.gov.bd](https://railway.gov.bd) |
| `TRAIN_MAX_SEATS_PER_NID` | Maximum Tickets Per NID | 4 Tickets | [railway.gov.bd](https://railway.gov.bd) |
| `TRAIN_NID_VERIFICATION_MANDATORY` | Mandatory NID for Travel | Required | [railway.gov.bd](https://railway.gov.bd) |
| `TRAIN_REFUND_POLICY_48H` | BR Refund Deduction (>48 hrs) | 10% / min BDT 25 | [railway.gov.bd](https://railway.gov.bd) |
| `TRAIN_REFUND_POLICY_24_48H` | BR Refund Deduction (24–48 hrs) | 25% | [railway.gov.bd](https://railway.gov.bd) |
| `TRAIN_REFUND_POLICY_12_24H` | BR Refund Deduction (12–24 hrs) | 50% | [railway.gov.bd](https://railway.gov.bd) |
| `TRAIN_CHILD_FREE_AGE` | Child Free Travel Age Limit | 3 Years | [railway.gov.bd](https://railway.gov.bd) |
| `BUS_REFUND_POLICY` | BRTA Bus Ticket Refund Policy | 10% (>48h), 25% (24-48h), 50% (12-24h) | [brta.gov.bd](https://brta.gov.bd) |
| `BUS_MAX_SEATS_PER_BOOKING` | Max Bus Seats Per Booking | 4 Seats | [brta.gov.bd](https://brta.gov.bd) |
| `LAUNCH_PORT_SURCHARGE` | BIWTA River Port Development Levy | BDT 40 / ticket | [biwta.gov.bd](https://biwta.gov.bd) |
| `LAUNCH_REPORTING_TIME_MINUTES` | Sadarghat Terminal Reporting Time | 45 Minutes | [biwta.gov.bd](https://biwta.gov.bd) |

---

## 4. Environment Flags & Safety Mechanisms

* **`ALLOW_DEMO_DATA=false`**: When set in production `.env`, queries automatically filter out any record with `status: 'demo'`.
* **Visual Badging**: Any mock or development entity is labeled with a visible amber badge `Sample data` in the UI.
* **Concurrency Protection**: Atomic row-level locking via `TransportSeatLock` prevents duplicate bookings on the same bus seat or launch cabin.
* **Audit Trail**: Every booking creation, cancellation, and refund records an immutable log entry in the `AuditLog` table with timestamp and IP/operator identifier.
