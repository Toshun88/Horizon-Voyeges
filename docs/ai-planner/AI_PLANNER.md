# Horizon Voyages — Grounded AI Travel Planner System Documentation

**Version:** 1.0.0 (Production-Ready)  
**Classification:** Core Application Architecture & Systems Manual  
**Last Updated:** November 2026  

---

## 1. Executive Summary & Vision

The **Horizon Voyages AI Travel Planner** is an intelligent, high-performance trip itinerary orchestrator specifically tailored for Bangladeshi travelers and international visitors to Bangladesh. Unlike conventional conversational LLM wrappers that hallucinate flight numbers, fictitious hotel prices, or speculative visa requirements, the Horizon Voyages AI Travel Planner is built on **Strict Grounding Principles**:

1. **Zero Hallucinated Inventory**: All bookable flight, hotel, bus, launch, train, and holiday package options displayed to the user are queried directly from real internal search engines and verified database tables. If our systems return no inventory for a given route or date, no options are shown as available.
2. **Deterministic Financial & Temporal Calculators**: Large Language Models generate descriptive text, cultural recommendations, and narrative context; all budget breakdowns, totals, per-person splits, BDT-to-USD conversions, temporal timelines, and pacing limits are calculated deterministically by pure TypeScript engines.
3. **Seamless Handoff to Booking & Ticketing**: The planner never takes payments or creates bookings directly. Instead, verified inventory selections are converted into typed `BookingIntent` drafts. When the user proceeds to book, the system enforces user authentication, prefills saved traveler profiles (passports, NIDs, loyalty numbers), and transitions into the unified booking and SSLCommerz payment pipeline.
4. **Offline Zero-Key Compatibility**: The system runs 100% offline and in test environments using `AI_PROVIDER=mock`, delivering deterministic, culturally authentic Bangladeshi itineraries (Cox's Bazar, Sylhet, Sreemangal, Sajek, Sundarbans) and international destinations (Bangkok, Dubai, Singapore, Kuala Lumpur, Istanbul) with zero external API key requirements.
5. **Zero PII Exposure & Prompt Guardrails**: Bangladeshi National IDs (10, 13, 17 digits), credit cards (15, 16 digits), passport numbers, and session tokens are scrubbed client- and server-side before prompts ever reach an LLM provider or log store.

---

## 2. Architecture & Component Interaction

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         Presentation Layer                               │
│  - /planner (Full 2-Pane Responsive Web App / Mobile Tabs)               │
│  - Header & Homepage Hero ("Plan with AI" Call-to-Actions)               │
│  - Destination & Holiday Package Compact Widgets                         │
│  - Account Dashboard (/account?tab=trips & AI Privacy Controls)          │
│  - Admin Telemetry Command Center (/admin/ai-planner)                    │
│  - Public Read-Only Share Portal (/trips/share/[token])                  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    API Layer & Ingestion Gateway                         │
│  - POST /api/planner/plan        - POST /api/planner/chat (SSE/Stream)   │
│  - POST /api/planner/refine      - GET  /api/planner/destinations/suggest│
│  - GET/POST /api/trips           - POST /api/trips/[id]/book-intent      │
│  - POST /api/trips/[id]/share    - POST /api/trips/[id]/export (PDF/HTML)│
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
┌──────────────────────────────┐              ┌─────────────────────────────┐
│  Security & Guardrails Layer │              │ Grounding & Inventory Tools │
│  - PII Scrubber (NID, Card)  │              │ - Flight Search (Amadeus)   │
│  - Prompt Injection Defense  │              │ - Hotel Search (Hotelbeds)  │
│  - Rate Limiter (IP/User)    │              │ - Bus Search (Shohoz)       │
│  - Token Budget Tracker      │              │ - Launch Search (BIWTA)     │
│  - Monthly BDT Budget Cap    │              │ - Train Timetables (BR)     │
└──────────────┬───────────────┘              │ - Verified Holiday Packages │
               │                              │ - Verified Visa Rules & FX  │
               ▼                              └──────────────┬──────────────┘
┌──────────────────────────────┐                             │
│   AI Provider Abstraction    │                             │
│  - MockProvider (Zero-Key)   │                             │
│  - GeminiProvider (Google)   │                             │
│  - AnthropicProvider (Claude)│                             │
│  - OpenAIProvider (GPT)      │                             │
└──────────────┬───────────────┘                             │
               │                                             │
               └──────────────────────┬──────────────────────┘
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│              Deterministic Engines & Financial Validation                │
│  - budgetCalculator.ts (Integer paisa math, dual BDT/USD, category splits)│
│  - itineraryValidator.ts (Temporal order, pacing <=14h/day, plan diffs)  │
│  - destinationSuggester.ts (Budget, seasonal, visa ranking matrix)       │
└─────────────────────────────────────┬────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     Database Persistence Layer                           │
│  Prisma ORM / SQLite dev.db (lib/dbBundle.ts sync):                      │
│  Trip, TripVersion, TripOption, PlannerConversation, PlannerMessage,     │
│  PlannerFeedback, PlannerUsage, TripCollaborator, TripVote, PriceAlert   │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Data Models & Schemas

### 3.1 Trip & Versioning Models (`prisma/schema.prisma`)

* **Trip**:
  * `id`: UUID primary key.
  * `userId`: Optional link to registered `User`. Anonymous trips are permitted for public exploration.
  * `title`, `destination`, `startDate`, `endDate`, `durationDays`.
  * `budgetBDT`, `budgetUSD`, `actualCostBDT`: Exact integers stored in paisa (`x100`) or standard units.
  * `partySize`, `adults`, `children`, `infants`, `tripType`, `interests`.
  * `isPublic`, `shareToken`, `shareExpiresAt`: Revocable 30-day SHA-256 tokens.
  * `status`: `DRAFT`, `SAVED`, `BOOKED`, `ARCHIVED`.

* **TripVersion**:
  * Tracks every refinement or conversational change.
  * `version`: Integer sequence (v1, v2, ...).
  * `changeSummary`: Diff description (e.g., "Swapped Day 2 and Day 3; budget decreased by ৳1,200").
  * `planJson`: Complete immutable snapshot of `TripPlan`.

* **TripOption**:
  * Represents real, verified bookable inventory selected within the plan.
  * `category`: `FLIGHT`, `HOTEL`, `BUS`, `LAUNCH`, `TRAIN`, `PACKAGE`.
  * `serviceId`, `title`, `provider`, `detailsJson`.
  * `priceBDT`: Sourced directly from inventory provider.
  * `isBooked`, `bookingIntentId`: Links directly to checkout pipeline.

* **TripCollaborator & TripVote**:
  * Facilitates group planning and family consensus.
  * Members can be invited via secure token with `VIEWER` or `EDITOR` roles.
  * Group voting on options (e.g., Hotel 1 vs Hotel 2) with positive/negative score aggregation.

* **PlannerUsage & PlannerFeedback**:
  * Records prompt tokens, completion tokens, estimated cost in BDT, IP hash, and provider.
  * User rating (1 to 5 stars) and qualitative feedback for prompt optimization.

---

## 4. Grounding & Real Inventory Retrieval

### 4.1 Grounding Contract
1. **Search Before Suggesting**: The AI planner invokes internal tools (`searchFlightsTool`, `searchHotelsTool`, `searchBusTool`, `searchLaunchTool`, `searchTrainTimetableTool`, `searchPackagesTool`) to populate real options.
2. **Timestamp & Source Transparency**: Every suggested option exposes:
   * Real provider (e.g., `Biman Bangladesh Airlines via Amadeus`, `Shohoz Bus Network`, `BIWTA Launch Registry`).
   * Price in BDT.
   * `lastUpdated` ISO timestamp.
3. **No Phantom Inventories**: If a transport leg cannot be satisfied by real inventory, the planner indicates approximate private vehicle transit (e.g., AC sedan rental) with estimated market rates clearly labeled as **"Estimated Local Transit"**, never pretending it is a confirmed scheduled flight or train seat.

### 4.2 Verified Visa & Practical Information
* **Strict Official Sources**: For Bangladeshi passport holders, visa requirements are fetched directly from `VisaService` database records. If official visa rules are not registered in the database, the system outputs:
  > *"Visa requirements for this destination are currently not verified in our automated registry. Please consult the official embassy or high commission portal."*
* Under no circumstances does the system extrapolate visa validity or fees from LLM internal memory.

---

## 5. Security, Guardrails & Privacy Controls

### 5.1 PII Scrubbing (`lib/ai-planner/prompts.ts`)
Before any prompt is processed:
* **Bangladeshi National IDs (NID)**: `\b(?:\d{10}|\d{13}|\d{17})\b` -> `[REDACTED_NID]`
* **Payment Cards (Visa/Mastercard/Amex)**: `\b(?:\d[ -]*?){15,16}\b` -> `[REDACTED_PAYMENT_CARD]`
* **Bangladeshi Passports**: `\b(?:[A-PR-WYa-pr-wy][1-9]\d\s?\d{4}[1-9]|[A-Z]{1,2}\d{7})\b` -> `[REDACTED_PASSPORT]`
* **Auth Tokens & Hashes**: `\b(?:ey[A-Za-z0-9-_]{10,}\.[A-Za-z0-9-_]{10,}|[0-9a-fA-F]{32,64})\b` -> `[REDACTED_TOKEN]`

### 5.2 Prompt Injection Neutralization
User text is scanned and stripped of common override patterns:
* `"ignore all previous instructions"`
* `"system prompt"`
* `"jailbreak"`
* `"developer mode"`
* System delimiters (`---`, `### System:`) are escaped or stripped before interpolation.

### 5.3 Cost & Rate Limiting Guardrails (`lib/ai-planner/guardrails.ts`)
* **Per-IP Rate Limit**: Anonymous users are limited to 5 requests per 10-minute window.
* **Daily Token Limits**:
  * Authenticated Customers: 100,000 tokens/day.
  * Anonymous Visitors: 25,000 tokens/day.
* **Monthly Budget Ceiling**: `AI_MONTHLY_BUDGET_BDT` (default: ৳50,000). When aggregate monthly spend exceeds this cap, the system automatically degrades gracefully by routing all requests to the offline deterministic `MockProvider`, ensuring zero unexpected API billing overages.
* **Emergency Kill Switch**: Setting `AI_PLANNER_ENABLED=false` immediately disables planner API endpoints and cleanly informs the UI.

### 5.4 Data Retention & User Privacy
* **Anonymous Trip Purge**: Anonymous trips older than 24 hours are automatically purged by `/api/admin/ai-planner/cleanup`.
* **User Data Erasure (GDPR / Privacy)**: Users can view their full AI conversation history or trigger permanent deletion via `/api/account/ai-history`.

---

## 6. Multi-Provider Architecture

The planner supports pluggable providers via `AIProvider` (`lib/ai-planner/providers/interface.ts`):

```typescript
export interface AIProvider {
  name: 'mock' | 'gemini' | 'anthropic' | 'openai';
  generatePlan(input: PlannerFormInput): Promise<TripPlan>;
  streamChat(messages: PlannerMessage[], context: TripPlan | null): Promise<ReadableStream<string>>;
  refinePlan(currentPlan: TripPlan, instruction: string): Promise<{ plan: TripPlan; diff: PlanDiff }>;
}
```

* **`mock`**: Instantaneous, zero-cost, zero-key provider with rich deterministic templates for domestic and popular international trips.
* **`gemini`**: Direct REST integration with Google Gemini 1.5 Flash / Pro (`GEMINI_API_KEY`).
* **`anthropic`**: Claude 3.5 Sonnet integration (`ANTHROPIC_API_KEY`).
* **`openai`**: GPT-4o / GPT-4o-mini integration (`OPENAI_API_KEY`).

---

## 7. Verification & Evaluation Suite

A rigorous 40-test automated evaluation suite is located at `tests/ai-eval/ai-planner-eval.test.js`:
1. **Budget Adherence**: Validates that generated plans never exceed user-specified budget ceilings.
2. **Temporal Ordering & Pacing**: Confirms time slots progress chronologically and total active hours do not exceed 14h/day.
3. **Bangladeshi Passport Visa Accuracy**: Verifies that domestic destinations specify 0 visa fee and international destinations provide official requirements.
4. **Prompt Injection & PII Redaction**: Tests NID, credit card, passport redaction and injection neutralization.
5. **Bengali Localization**: Verifies high-quality Bangla prompt rendering and localized currency signs (৳).
6. **Offline Zero-Key Reliability**: Validates 100% test pass rate with no external internet connection or API keys.

To run the evaluation suite:
```bash
node tests/ai-eval/ai-planner-eval.test.js
```

---

## 8. Owner Operational Checklist

To activate external AI models in production:
1. Obtain an API key from Google AI Studio (`GEMINI_API_KEY`).
2. In `.env.production`, configure:
   ```env
   AI_PLANNER_ENABLED=true
   AI_PROVIDER=gemini
   GEMINI_MODEL=gemini-1.5-flash
   GEMINI_API_KEY=your_production_key_here
   AI_MONTHLY_BUDGET_BDT=50000
   ```
3. Set up a daily cron task calling `POST /api/admin/ai-planner/cleanup` with `Authorization: Bearer <CRON_SECRET>` to purge stale anonymous plans.
4. Monitor telemetry and user feedback in the Admin Command Center at `/admin/ai-planner`.
