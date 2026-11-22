# Horizon Voyages — Comprehensive System Inventory

**Generated:** November 2026  
**Classification:** Audit Baseline Artifact  
**Environment:** Next.js 15 App Router (React 19, TypeScript, Tailwind, Prisma)  

---

## 1. Application Page Routes (58 Pages)

| # | Route | Layout Scope | Purpose / Functional Domain |
|---|---|---|---|
| 1 | `/` | `app/layout.tsx` | Homepage & Omnichannel Search Hero |
| 2 | `/about` | `app/layout.tsx` | Content / Legal / Utility Page |
| 3 | `/account` | `app/layout.tsx` | Customer Account, Saved Travelers & Trips |
| 4 | `/account\bookings` | `app/layout.tsx` | Customer Account, Saved Travelers & Trips |
| 5 | `/admin` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 6 | `/admin\ai-planner` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 7 | `/admin\crm\campaigns` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 8 | `/admin\crm\customers` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 9 | `/admin\crm\customers\[id]` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 10 | `/admin\crm\pipeline` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 11 | `/admin\crm\quotes` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 12 | `/admin\login` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 13 | `/admin\payments\reconciliation` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 14 | `/admin\payments\test-tools` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 15 | `/admin\scan` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 16 | `/admin\support\analytics` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 17 | `/admin\support\disruptions` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 18 | `/admin\support\inbox` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 19 | `/admin\support\tickets` | `app/layout.tsx` | Admin Management, Telemetry & Operations |
| 20 | `/agent` | `app/layout.tsx` | B2B Travel Agent Portal |
| 21 | `/blog` | `app/layout.tsx` | Content / Legal / Utility Page |
| 22 | `/blog\[slug]` | `app/layout.tsx` | Content / Legal / Utility Page |
| 23 | `/booking` | `app/layout.tsx` | Authenticated Booking Flow & Seat Reservation |
| 24 | `/booking\status` | `app/layout.tsx` | Authenticated Booking Flow & Seat Reservation |
| 25 | `/bus` | `app/layout.tsx` | Inter-district Bus Schedules & Seat Selection |
| 26 | `/bus-launch` | `app/layout.tsx` | Inter-district Bus Schedules & Seat Selection |
| 27 | `/contact` | `app/layout.tsx` | Customer Support & Help Centre |
| 28 | `/corporate` | `app/layout.tsx` | Content / Legal / Utility Page |
| 29 | `/counter` | `app/layout.tsx` | High-Speed Staff Branch POS Counter |
| 30 | `/counter\reports` | `app/layout.tsx` | High-Speed Staff Branch POS Counter |
| 31 | `/destinations` | `app/layout.tsx` | Content / Legal / Utility Page |
| 32 | `/destinations\[slug]` | `app/layout.tsx` | Content / Legal / Utility Page |
| 33 | `/faq` | `app/layout.tsx` | Content / Legal / Utility Page |
| 34 | `/flights` | `app/layout.tsx` | Flight Search & Results |
| 35 | `/help` | `app/layout.tsx` | Customer Support & Help Centre |
| 36 | `/help\requests` | `app/layout.tsx` | Customer Support & Help Centre |
| 37 | `/help\status` | `app/layout.tsx` | Customer Support & Help Centre |
| 38 | `/holidays` | `app/layout.tsx` | Curated Holiday & Umrah Packages |
| 39 | `/holidays\[slug]` | `app/layout.tsx` | Curated Holiday & Umrah Packages |
| 40 | `/hotels` | `app/layout.tsx` | Hotel Search, Directory & Room Selection |
| 41 | `/hotels\[slug]` | `app/layout.tsx` | Hotel Search, Directory & Room Selection |
| 42 | `/launch` | `app/layout.tsx` | River Vessel Cabins & BIWTA Passenger Manifest |
| 43 | `/login` | `app/layout.tsx` | Content / Legal / Utility Page |
| 44 | `/manage-booking` | `app/layout.tsx` | Content / Legal / Utility Page |
| 45 | `/offers` | `app/layout.tsx` | Content / Legal / Utility Page |
| 46 | `/offline` | `app/layout.tsx` | Content / Legal / Utility Page |
| 47 | `/pay\[token]` | `app/layout.tsx` | SSLCommerz Checkout & Payment Token Verification |
| 48 | `/planner` | `app/layout.tsx` | Grounded AI Travel Planner Workspace |
| 49 | `/privacy` | `app/layout.tsx` | Content / Legal / Utility Page |
| 50 | `/refund-policy` | `app/layout.tsx` | Content / Legal / Utility Page |
| 51 | `/signup` | `app/layout.tsx` | Content / Legal / Utility Page |
| 52 | `/terms` | `app/layout.tsx` | Content / Legal / Utility Page |
| 53 | `/train` | `app/layout.tsx` | Bangladesh Railway Intercity Timetables & Seat Request |
| 54 | `/train\[number]` | `app/layout.tsx` | Bangladesh Railway Intercity Timetables & Seat Request |
| 55 | `/trips\share\[token]` | `app/layout.tsx` | Public Read-Only Trip Share Portal |
| 56 | `/unsubscribe` | `app/layout.tsx` | Content / Legal / Utility Page |
| 57 | `/verify\[code]` | `app/layout.tsx` | Content / Legal / Utility Page |
| 58 | `/visa` | `app/layout.tsx` | Verified Visa Requirements & Checklist |

---

## 2. API Routes & Endpoints (142 Endpoints)

| # | Endpoint | Access Level | Domain |
|---|---|---|---|
| 1 | `/api/account\2fa` | CUSTOMER (Auth) | General / Core API |
| 2 | `/api/account\ai-history` | CUSTOMER (Auth) | General / Core API |
| 3 | `/api/account\bookings` | CUSTOMER (Auth) | General / Core API |
| 4 | `/api/account\privacy` | CUSTOMER (Auth) | General / Core API |
| 5 | `/api/account\profile` | CUSTOMER (Auth) | General / Core API |
| 6 | `/api/account\sessions` | CUSTOMER (Auth) | General / Core API |
| 7 | `/api/account\travelers` | CUSTOMER (Auth) | General / Core API |
| 8 | `/api/admin\ai-planner` | ADMIN | General / Core API |
| 9 | `/api/admin\ai-planner\cleanup` | ADMIN | General / Core API |
| 10 | `/api/admin\bookings\status` | ADMIN | General / Core API |
| 11 | `/api/admin\data-quality` | ADMIN | General / Core API |
| 12 | `/api/admin\finance\export` | ADMIN | General / Core API |
| 13 | `/api/admin\inventory` | ADMIN | General / Core API |
| 14 | `/api/admin\inventory\export` | ADMIN | General / Core API |
| 15 | `/api/admin\inventory\import` | ADMIN | General / Core API |
| 16 | `/api/admin\payments\reconciliation` | ADMIN | General / Core API |
| 17 | `/api/admin\pricing-rules` | ADMIN | General / Core API |
| 18 | `/api/admin\reconciliation` | ADMIN | General / Core API |
| 19 | `/api/admin\stats` | ADMIN | General / Core API |
| 20 | `/api/admin\suppliers` | ADMIN | General / Core API |
| 21 | `/api/admin\tickets\checkin` | ADMIN | General / Core API |
| 22 | `/api/admin\train` | ADMIN | General / Core API |
| 23 | `/api/admin\transport\assisted-trains` | ADMIN | General / Core API |
| 24 | `/api/admin\users` | ADMIN | General / Core API |
| 25 | `/api/agent` | AGENT | General / Core API |
| 26 | `/api/agent\topup` | AGENT | General / Core API |
| 27 | `/api/airports\search` | PUBLIC | Flights |
| 28 | `/api/analytics\vitals` | PUBLIC | General / Core API |
| 29 | `/api/auth\google` | PUBLIC | Authentication & Security |
| 30 | `/api/auth\login` | PUBLIC | Authentication & Security |
| 31 | `/api/auth\logout` | PUBLIC | Authentication & Security |
| 32 | `/api/auth\me` | PUBLIC | Authentication & Security |
| 33 | `/api/auth\merge-bookings` | PUBLIC | Authentication & Security |
| 34 | `/api/auth\otp\send` | PUBLIC | Authentication & Security |
| 35 | `/api/auth\otp\verify` | PUBLIC | Authentication & Security |
| 36 | `/api/auth\password\change` | PUBLIC | Authentication & Security |
| 37 | `/api/auth\password\forgot` | PUBLIC | Authentication & Security |
| 38 | `/api/auth\password\reset` | PUBLIC | Authentication & Security |
| 39 | `/api/auth\reauthenticate` | PUBLIC | Authentication & Security |
| 40 | `/api/auth\signup` | PUBLIC | Authentication & Security |
| 41 | `/api/booking\intent` | Mixed / Verified | General / Core API |
| 42 | `/api/bookings` | Mixed / Verified | General / Core API |
| 43 | `/api/bookings\lookup` | Mixed / Verified | General / Core API |
| 44 | `/api/bus\book` | PUBLIC | Bus |
| 45 | `/api/bus\cancel` | PUBLIC | Bus |
| 46 | `/api/bus\lock` | PUBLIC | Bus |
| 47 | `/api/bus\search` | PUBLIC | Bus |
| 48 | `/api/bus\trips\[id]\seats` | PUBLIC | Bus |
| 49 | `/api/counter\audit` | STAFF/ADMIN | Counter POS |
| 50 | `/api/counter\auth\verify-pin` | STAFF/ADMIN | Counter POS |
| 51 | `/api/counter\bookings\lookup` | STAFF/ADMIN | Counter POS |
| 52 | `/api/counter\bookings\refund` | STAFF/ADMIN | Counter POS |
| 53 | `/api/counter\commissions` | STAFF/ADMIN | Counter POS |
| 54 | `/api/counter\corporate\accounts` | STAFF/ADMIN | Counter POS |
| 55 | `/api/counter\customers\quick-create` | STAFF/ADMIN | Counter POS |
| 56 | `/api/counter\customers\search` | STAFF/ADMIN | Counter POS |
| 57 | `/api/counter\reports\daily` | STAFF/ADMIN | Counter POS |
| 58 | `/api/counter\sales\complete` | STAFF/ADMIN | Counter POS |
| 59 | `/api/counter\sales\void` | STAFF/ADMIN | Counter POS |
| 60 | `/api/counter\shifts\[id]\report` | STAFF/ADMIN | Counter POS |
| 61 | `/api/counter\shifts\close` | STAFF/ADMIN | Counter POS |
| 62 | `/api/counter\shifts\current` | STAFF/ADMIN | Counter POS |
| 63 | `/api/counter\shifts\open` | STAFF/ADMIN | Counter POS |
| 64 | `/api/counter\tickets\reprint` | STAFF/ADMIN | Counter POS |
| 65 | `/api/crm\analytics` | PUBLIC | General / Core API |
| 66 | `/api/crm\analytics\export` | PUBLIC | General / Core API |
| 67 | `/api/crm\campaigns` | PUBLIC | General / Core API |
| 68 | `/api/crm\campaigns\[id]\dispatch` | PUBLIC | General / Core API |
| 69 | `/api/crm\customers` | PUBLIC | General / Core API |
| 70 | `/api/crm\customers\[id]` | PUBLIC | General / Core API |
| 71 | `/api/crm\customers\[id]\notes` | PUBLIC | General / Core API |
| 72 | `/api/crm\customers\[id]\reveal-pii` | PUBLIC | General / Core API |
| 73 | `/api/crm\customers\[id]\tasks` | PUBLIC | General / Core API |
| 74 | `/api/crm\disruptions\broadcast` | PUBLIC | General / Core API |
| 75 | `/api/crm\disruptions\identify` | PUBLIC | General / Core API |
| 76 | `/api/crm\disruptions\waiver-refund` | PUBLIC | General / Core API |
| 77 | `/api/crm\inbox\conversations` | PUBLIC | General / Core API |
| 78 | `/api/crm\inbox\conversations\[id]` | PUBLIC | General / Core API |
| 79 | `/api/crm\inbox\conversations\[id]\messages` | PUBLIC | General / Core API |
| 80 | `/api/crm\inbox\webhook\[channel]` | PUBLIC | General / Core API |
| 81 | `/api/crm\leads` | PUBLIC | General / Core API |
| 82 | `/api/crm\leads\[id]` | PUBLIC | General / Core API |
| 83 | `/api/crm\quotes` | PUBLIC | General / Core API |
| 84 | `/api/crm\quotes\[id]\convert` | PUBLIC | General / Core API |
| 85 | `/api/crm\templates` | PUBLIC | General / Core API |
| 86 | `/api/crm\tickets` | PUBLIC | General / Core API |
| 87 | `/api/crm\tickets\[id]` | PUBLIC | General / Core API |
| 88 | `/api/crm\tickets\[id]\merge` | PUBLIC | General / Core API |
| 89 | `/api/crm\tickets\[id]\split` | PUBLIC | General / Core API |
| 90 | `/api/crm\unsubscribe` | PUBLIC | General / Core API |
| 91 | `/api/cron\jobs` | PUBLIC | General / Core API |
| 92 | `/api/cron\payments-check` | PUBLIC | General / Core API |
| 93 | `/api/cron\verify-pending-payments` | PUBLIC | General / Core API |
| 94 | `/api/currency\rates` | PUBLIC | General / Core API |
| 95 | `/api/enquiries` | PUBLIC | General / Core API |
| 96 | `/api/flights\search` | PUBLIC | Flights |
| 97 | `/api/health` | PUBLIC | General / Core API |
| 98 | `/api/health\providers` | PUBLIC | General / Core API |
| 99 | `/api/help\faqs` | PUBLIC | General / Core API |
| 100 | `/api/help\requests\[ticketNumber]` | PUBLIC | General / Core API |
| 101 | `/api/help\requests\[ticketNumber]\feedback` | PUBLIC | General / Core API |
| 102 | `/api/hotels\search` | PUBLIC | Hotels |
| 103 | `/api/launch\book` | PUBLIC | Launch |
| 104 | `/api/launch\lock` | PUBLIC | Launch |
| 105 | `/api/launch\search` | PUBLIC | Launch |
| 106 | `/api/payments\initiate` | Mixed / Verified | Payments & Gateway |
| 107 | `/api/payments\links` | Mixed / Verified | Payments & Gateway |
| 108 | `/api/payments\sslcommerz\cancel` | Mixed / Verified | Payments & Gateway |
| 109 | `/api/payments\sslcommerz\fail` | Mixed / Verified | Payments & Gateway |
| 110 | `/api/payments\sslcommerz\ipn` | Mixed / Verified | Payments & Gateway |
| 111 | `/api/payments\sslcommerz\success` | Mixed / Verified | Payments & Gateway |
| 112 | `/api/payments\status` | Mixed / Verified | Payments & Gateway |
| 113 | `/api/planner\chat` | PUBLIC | AI Planner |
| 114 | `/api/planner\destinations\suggest` | PUBLIC | AI Planner |
| 115 | `/api/planner\feedback` | PUBLIC | AI Planner |
| 116 | `/api/planner\plan` | PUBLIC | AI Planner |
| 117 | `/api/planner\refine` | PUBLIC | AI Planner |
| 118 | `/api/privacy\delete-request` | PUBLIC | General / Core API |
| 119 | `/api/promo\validate` | PUBLIC | General / Core API |
| 120 | `/api/reference` | PUBLIC | General / Core API |
| 121 | `/api/train\[number]\schedule` | PUBLIC | Train |
| 122 | `/api/train\assisted-request` | PUBLIC | Train |
| 123 | `/api/train\auto-allocate` | PUBLIC | Train |
| 124 | `/api/train\confirm-booking` | PUBLIC | Train |
| 125 | `/api/train\hold` | PUBLIC | Train |
| 126 | `/api/train\release-hold` | PUBLIC | Train |
| 127 | `/api/train\runs\[runId]\availability` | PUBLIC | Train |
| 128 | `/api/train\search` | PUBLIC | Train |
| 129 | `/api/train\stations` | PUBLIC | Train |
| 130 | `/api/transport\rules` | PUBLIC | General / Core API |
| 131 | `/api/transport\search` | PUBLIC | General / Core API |
| 132 | `/api/trips` | CUSTOMER (Auth) | General / Core API |
| 133 | `/api/trips\[id]` | CUSTOMER (Auth) | General / Core API |
| 134 | `/api/trips\[id]\book-intent` | CUSTOMER (Auth) | General / Core API |
| 135 | `/api/trips\[id]\collaborate` | CUSTOMER (Auth) | General / Core API |
| 136 | `/api/trips\[id]\duplicate` | CUSTOMER (Auth) | General / Core API |
| 137 | `/api/trips\[id]\export` | CUSTOMER (Auth) | General / Core API |
| 138 | `/api/trips\[id]\price-alert` | CUSTOMER (Auth) | General / Core API |
| 139 | `/api/trips\[id]\share` | CUSTOMER (Auth) | General / Core API |
| 140 | `/api/trips\[id]\vote` | CUSTOMER (Auth) | General / Core API |
| 141 | `/api/trips\share\[token]` | CUSTOMER (Auth) | General / Core API |
| 142 | `/api/webhooks\[provider]` | PUBLIC | General / Core API |

---

## 3. UI Component Inventory (51 Components)

| # | Component Path | Category |
|---|---|---|
| 1 | `components/ai-planner/BudgetPanel.tsx` | ai-planner |
| 2 | `components/ai-planner/ChatConversationView.tsx` | ai-planner |
| 3 | `components/ai-planner/CompactPlannerWidget.tsx` | ai-planner |
| 4 | `components/ai-planner/DestinationSuggestionsModal.tsx` | ai-planner |
| 5 | `components/ai-planner/ItineraryView.tsx` | ai-planner |
| 6 | `components/ai-planner/LiveOptionsPanel.tsx` | ai-planner |
| 7 | `components/ai-planner/QuickIntakeForm.tsx` | ai-planner |
| 8 | `components/ai-planner/ShareModal.tsx` | ai-planner |
| 9 | `components/analytics/Analytics.tsx` | analytics |
| 10 | `components/auth/CheckoutAuthModal.tsx` | auth |
| 11 | `components/auth/OtpSixBoxInput.tsx` | auth |
| 12 | `components/booking/Step1Travelers.tsx` | booking |
| 13 | `components/booking/Step2Review.tsx` | booking |
| 14 | `components/booking/Step3Payment.tsx` | booking |
| 15 | `components/booking/Step4Confirmation.tsx` | booking |
| 16 | `components/counter/CloseShiftModal.tsx` | counter |
| 17 | `components/counter/LockScreenModal.tsx` | counter |
| 18 | `components/counter/LookupRefundModal.tsx` | counter |
| 19 | `components/counter/OpenShiftModal.tsx` | counter |
| 20 | `components/counter/PrintTicketModal.tsx` | counter |
| 21 | `components/home/AppDownloadSection.tsx` | home |
| 22 | `components/home/BlogPreview.tsx` | home |
| 23 | `components/home/HajjUmrahBanner.tsx` | home |
| 24 | `components/home/HeroSection.tsx` | home |
| 25 | `components/home/HolidayPackages.tsx` | home |
| 26 | `components/home/OffersCarousel.tsx` | home |
| 27 | `components/home/PartnersMarquee.tsx` | home |
| 28 | `components/home/PopularFlights.tsx` | home |
| 29 | `components/home/ReviewsSlider.tsx` | home |
| 30 | `components/home/TopHotels.tsx` | home |
| 31 | `components/home/VisaAssistanceSection.tsx` | home |
| 32 | `components/home/WhyBookWithUs.tsx` | home |
| 33 | `components/layout/BackToTop.tsx` | layout |
| 34 | `components/layout/ClientLayout.tsx` | layout |
| 35 | `components/layout/CookieConsent.tsx` | layout |
| 36 | `components/layout/Footer.tsx` | layout |
| 37 | `components/layout/Header.tsx` | layout |
| 38 | `components/layout/MobileBottomNav.tsx` | layout |
| 39 | `components/layout/MobileDrawer.tsx` | layout |
| 40 | `components/layout/WhatsAppFloating.tsx` | layout |
| 41 | `components/search/AirportSelectModal.tsx` | search |
| 42 | `components/search/BusLaunchSearchTab.tsx` | search |
| 43 | `components/search/BusSearchTab.tsx` | search |
| 44 | `components/search/FlightSearchTab.tsx` | search |
| 45 | `components/search/HolidaySearchTab.tsx` | search |
| 46 | `components/search/HotelSearchTab.tsx` | search |
| 47 | `components/search/LaunchSearchTab.tsx` | search |
| 48 | `components/search/SearchCard.tsx` | search |
| 49 | `components/search/TrainSearchTab.tsx` | search |
| 50 | `components/search/VisaSearchTab.tsx` | search |
| 51 | `components/ui/Logo.tsx` | ui |

---

## 4. Prisma Database Models (124 Models)

- `Account`
- `AgentProfile`
- `Airline`
- `Airport`
- `AuditLog`
- `AuthSession`
- `BlogPost`
- `Booking`
- `BookingDraft`
- `BookingIntent`
- `BookingItem`
- `Branch`
- `BusinessHours`
- `CampaignRecipient`
- `CashDrawerCount`
- `CashEntry`
- `CommissionRecord`
- `ConsentRecord`
- `Conversation`
- `CorporateAccount`
- `Counter`
- `CounterSale`
- `Country`
- `CouponWallet`
- `CrmLead`
- `CrmOpportunity`
- `CrmQuote`
- `CrmTask`
- `Customer`
- `CustomerContactMethod`
- `CustomerSegment`
- `CustomerTag`
- `DataSource`
- `Destination`
- `District`
- `Division`
- `DynamicPricingRule`
- `Enquiry`
- `ExchangeRate`
- `FAQArticle`
- `Flight`
- `GatewayTransaction`
- `Hotel`
- `InventoryLock`
- `Invoice`
- `LedgerEntry`
- `LoginAttempt`
- `MarketingCampaign`
- `Message`
- `MessageTemplate`
- `Newsletter`
- `NotificationJob`
- `NotificationPreference`
- `Offer`
- `OtpCode`
- `Package`
- `Passenger`
- `PasswordResetToken`
- `Payment`
- `PaymentAttempt`
- `PaymentLink`
- `PaymentLog`
- `PlannerConversation`
- `PlannerFeedback`
- `PlannerMessage`
- `PlannerUsage`
- `PriceAlert`
- `PriceAlertLink`
- `PublicHoliday`
- `Receipt`
- `ReconciliationRecord`
- `Refund`
- `Review`
- `Room`
- `SavedSearch`
- `Shift`
- `SlaPolicy`
- `StaffProfile`
- `Supplier`
- `SupportNote`
- `SupportTag`
- `SupportTeam`
- `SupportTicket`
- `SurveyResponse`
- `Ticket`
- `TicketDocument`
- `TicketEvent`
- `TrainAssistedRequest`
- `TrainClass`
- `TrainCoachComposition`
- `TrainCoachLayout`
- `TrainDisruption`
- `TrainFareTable`
- `TrainQuota`
- `TrainRun`
- `TrainSeatOccupancy`
- `TrainService`
- `TrainStagingImport`
- `TrainStation`
- `TrainStoppage`
- `TransportOperator`
- `TransportRoute`
- `TransportRule`
- `TransportSeat`
- `TransportSeatLock`
- `TransportTerminal`
- `TransportTrip`
- `TransportVehicle`
- `Traveler`
- `Trip`
- `TripCollaborator`
- `TripOption`
- `TripVersion`
- `TripVote`
- `TrustedDevice`
- `TwoFactorRecoveryCode`
- `Upazila`
- `User`
- `UserAddress`
- `VerificationToken`
- `VisaService`
- `WalkInCustomer`
- `WebhookEvent`
- `WishlistItem`

---

## 5. Environment Variables & Secret Configuration (73 Variables)

- `APP_ENV`
- `ALLOW_DEMO_DATA`
- `APP_BASE_URL`
- `DATABASE_URL`
- `ADMIN_PASSCODE`
- `WEBHOOK_SECRET`
- `DATA_ENCRYPTION_KEY`
- `FLIGHT_PROVIDER`
- `HOTEL_PROVIDER`
- `BUS_PROVIDER`
- `LAUNCH_PROVIDER`
- `PAYMENT_PROVIDER`
- `PAYMENT_GATEWAYS`
- `PAYMENT_CHANNELS_ENABLED`
- `NOTIFICATION_PROVIDER`
- `SMS_PROVIDER`
- `SSLCOMMERZ_STORE_ID`
- `SSLCOMMERZ_STORE_PASSWORD`
- `SSLCOMMERZ_IS_LIVE`
- `BKASH_APP_KEY`
- `BKASH_APP_SECRET`
- `BKASH_USERNAME`
- `BKASH_PASSWORD`
- `BKASH_BASE_URL`
- `NAGAD_MERCHANT_ID`
- `NAGAD_PUBLIC_KEY`
- `NAGAD_PRIVATE_KEY`
- `NAGAD_BASE_URL`
- `FLIGHT_API_KEY`
- `FLIGHT_API_SECRET`
- `FLIGHT_BASE_URL`
- `HOTEL_API_KEY`
- `HOTEL_API_SECRET`
- `HOTEL_BASE_URL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `SMTP_FROM_EMAIL`
- `SMTP_SECURE`
- `SMS_API_KEY`
- `SMS_SENDER_ID`
- `SMS_BASE_URL`
- `DOMESTIC_FLIGHT_MARKUP_PERCENT`
- `INTL_FLIGHT_MARKUP_PERCENT`
- `FLIGHT_SERVICE_FEE_BDT`
- `BOOKING_HOLD_TIMEOUT_MINUTES`
- `TRAIN_BOOKING_MODE`
- `CRON_SECRET`
- `AUTH_SECRET`
- `DATA_ENCRYPTION_KEY_VERSION`
- `DATA_ENCRYPTION_KEY_PREVIOUS`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `ADMIN_IP_ALLOWLIST`
- `WELCOME_COUPON_ENABLED`
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_HOTLINE`
- `NEXT_PUBLIC_WHATSAPP`
- `NEXT_PUBLIC_GA_ID`
- `NEXT_PUBLIC_FB_PIXEL_ID`
- `AI_PLANNER_ENABLED`
- `AI_PROVIDER`
- `AI_DAILY_TOKEN_LIMIT_USER`
- `AI_DAILY_TOKEN_LIMIT_ANON`
- `AI_MONTHLY_BUDGET_BDT`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `ANTHROPIC_API_KEY`
- `OPENAI_API_KEY`

---

## 6. Provider Adapters & Interfaces

- **FlightProvider**: `AmadeusFlightProvider` (Sandbox), `MockFlightProvider` (Zero-key fallback)
- **HotelProvider**: `HotelbedsHotelProvider` (APItude sandbox), `MockHotelProvider`
- **BusProvider**: `ShohozBusProvider` / `MockBusProvider` (BRTA gazetted fares, interactive seat maps)
- **LaunchProvider**: `BIWTALaunchProvider` / `MockLaunchProvider` (Sadarghat fleets, cabin tiers)
- **TrainProvider**: `BangladeshRailwayProvider` / `MockTrainProvider` (Assisted mode & station timetables)
- **PaymentProvider**: `SSLCommerzPaymentProvider` (Hosted sandbox & IPN verification), `MockPaymentProvider`
- **NotificationProvider**: `SMSNet24Provider` (Bangladeshi BTRC SMS sender), `MockNotificationProvider`
- **AIProvider**: `GeminiProvider` (Google AI Studio REST), `AnthropicStub`, `OpenAIStub`, `MockAIProvider` (Deterministic zero-key)

---

## 7. Roles & Authorization Matrix

- **CUSTOMER**: Standard authenticated traveler. Allowed to save trips, manage travelers, view bookings, request refunds.
- **AGENT**: B2B sub-agent. Allowed access to `/agent` portal, wallet top-up, agency commissions, wholesale fares.
- **STAFF**: Customer service and branch counter operator. Access to `/counter` (POS ticketing) and `/admin/support` (CRM inbox).
- **ADMIN**: Superuser. Unrestricted access to `/admin`, price rules, inventory import/export, supplier contracts, reconciliation, and `/admin/ai-planner`.
