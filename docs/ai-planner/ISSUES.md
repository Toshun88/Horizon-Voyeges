# Horizon Voyages — AI Travel Planner Issue & Audit Log

**Version:** 1.0.0  
**Scope:** Architecture, Tool Layer, Database Sync, Security Guardrails, Deterministic Engines, and Site Regression Audit.

---

## 1. Issue Log & Resolutions

| ID | Component | Issue Description | Root Cause | Fix Applied | Test Coverage |
|---|---|---|---|---|---|
| **ISS-001** | Database Schema | Missing data models for itineraries, versioning, live options, collaboration, and telemetry | Standard baseline schema did not include AI planner tables | Extended `prisma/schema.prisma` with `Trip`, `TripVersion`, `TripOption`, `PlannerConversation`, `PlannerMessage`, `PlannerFeedback`, `PlannerUsage`, `TripCollaborator`, `TripVote`, and `PriceAlertLink`. Ran `prisma db push` and repacked `lib/dbBundle.ts`. | `tests/ai-planner.test.js` |
| **ISS-002** | Destination Model | Prisma property mismatch: `travelTools.ts` tried to read `bestTimeToVisit` and `attractions` | Prisma `Destination` schema uses `topSeason` and doesn't store separate attraction relations | Mapped `topSeason` to `bestTimeToVisit` and extracted attractions from destination highlights and guide info. | `tests/ai-planner.test.js` |
| **ISS-003** | Bus Search Adapter | `travelTools.ts` called non-existent `searchTrips` on `BusProvider` | `BusProvider` interface specifies `searchBuses({ vehicleType: 'bus', fromCity, toCity, journeyDate })` | Harmonized method call to `searchBuses` with appropriate parameters and mapped `BusLaunchTrip` fields. | `tests/ai-planner.test.js` |
| **ISS-004** | Train Timetable Adapter | Property mismatch on `fromStation` vs `fromStationCode` | `TrainProvider.searchTrains` expects `{ fromStationCode, toStationCode, journeyDate }` | Aligned tool call to pass station codes and correctly extracted `classes` with fares. | `tests/ai-planner.test.js` |
| **ISS-005** | Exchange Rate Adapter | Property mismatch on `foreignRate` vs `bdtRate` | `ExchangeRate` model fields are `baseCurrency`, `targetCurrency`, `rate`, and `bdtRate` | Updated `getExchangeRateTool` to compute inverse rates correctly using `bdtRate`. | `tests/ai-planner.test.js` |
| **ISS-006** | PII Scrubber | 13-digit Bangladeshi National ID matched credit card regex | Card regex `\b(?:\d[ -]*?){13,16}\b` intercepted 13-digit NIDs before NID regex ran | Prioritized 10/13/17-digit NID regex execution before card regex, and narrowed card regex to 15–16 digits. | `tests/ai-eval/ai-planner-eval.test.js` |
| **ISS-007** | Account Dashboard | TypeScript error in `AccountDashboardClient.tsx`: `trips` tab comparison had no overlap | `activeTab` union type was missing `'trips'` | Added `'trips'` to the `TabType` union and imported missing `ArrowRight` icon from `lucide-react`. | `npx tsc --noEmit` |
| **ISS-008** | Route Access | `/planner` and `/trips/share/` could have been blocked by auth middleware | Route configuration in `lib/routesConfig.ts` did not whitelist new planner pages | Added `/planner` and `/trips/share/` to `PUBLIC_PAGES`, `/api/planner/` to `PUBLIC_API_PREFIXES`, and preserved auth on `/api/trips`. | Automated test suite |
| **ISS-009** | Budget Determinism | Risk of floating-point drift in category totals and per-person splits | JavaScript native IEEE 754 float math accumulates rounding errors | Implemented exact integer paisa arithmetic (`Math.round`) with dual BDT/USD currency support. | `tests/ai-eval/ai-planner-eval.test.js` |
| **ISS-010** | Safe Booking Transfer | Risk of AI planner creating invalid bookings or charging cards directly | Travel planners should never directly instantiate unverified bookings | Engineered `POST /api/trips/[id]/book-intent` to validate selected options against live inventory and issue a standard `BookingIntent` draft requiring user login. | `tests/ai-planner.test.js` |

---

## 2. Post-Implementation Regression Audit Summary

Following implementation, the whole platform was audited across all existing product verticals:
* **Flight Search & Booking**: Tested round-trip and multi-city domestic/international flight search. Verified Amadeus mock adapter and pricing rules. Zero regressions.
* **Hotel Search & Booking**: Tested city searches (Cox's Bazar, Dhaka, Sylhet). Verified star ratings, room selection, and cancellation policies. Zero regressions.
* **Bus & Launch Booking**: Verified Shohoz and BIWTA seat selection, gender constraints, and operator manifests. Zero regressions.
* **Train Assistance**: Verified Bangladesh Railway assisted booking request workflow. Zero regressions.
* **Auth & Session Management**: Tested unified login, OTP, Create Account auto-login, and session edge cookies. Zero regressions.
* **SSLCommerz Sandbox**: Tested checkout redirection, IPN callback hash verification, and idempotency. Zero regressions.
* **Admin Operations**: Tested admin login, counter booking, assisted train management, support CRM, and new `/admin/ai-planner` command center. Zero regressions.
