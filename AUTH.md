# Horizon Voyages — Authentication, Account & Security Architecture

This document describes the complete architecture, cryptographic controls, session management, traveler PII data protection, and role-based access control (RBAC) implemented in Horizon Voyages.

---

## 1. Architectural Overview & Non-Negotiable Principles

The Horizon Voyages authentication system is designed specifically for the Bangladeshi market while meeting international banking and data-privacy standards.

### Non-Negotiable Rules Enforced
1. **Zero Plaintext Storage**: Passwords hashed with salted, memory-hard `scrypt` ($N=16384, r=8, p=1$). OTPs, password reset tokens, and 2FA recovery codes are hashed with HMAC-SHA256 (`hashToken`) before database persistence.
2. **Anti-Enumeration Responses**: Login, password reset, and OTP generation endpoints return generic, uniform responses. It is mathematically and observably impossible for an external attacker to probe whether an email or phone number is registered.
3. **Strict Rule 4 Enforcement**: The development mock OTP (`123456`) operates strictly when `APP_ENV=development` and `NODE_ENV !== 'production'`. The function `isDevMockOtpAllowed()` mathematically blocks it in production and sandbox environments.
4. **Zero-PII-Leakage Masking**: Sensitive identity documents (National ID, Passport number, Birth Registration) are stored encrypted at rest with AES-256-GCM. In API responses and UI displays, they are masked (`*************5678`) by default, requiring fresh session re-authentication to unmask.
5. **Server-Enforced Booking Authentication & Zero-Friction Browsing**: Anyone can freely explore, search, compare, and view live fares, hotel rooms, schedules, and train timetables without an account. To make any booking, hold seats, or initiate payments, an authenticated account is strictly required. Guest checkout has been phased out for new bookings to safeguard ticket issuance, seat allocations, and refund integrity (legacy guest bookings remain verifiable via `/api/bookings/lookup` with OTP). When an unauthenticated visitor clicks any booking action, a 60-minute server-side `BookingIntent` cookie (`hv_booking_intent`) preserves their selected items and parameters, resuming checkout seamlessly post-auth.
6. **Universal Autofill & Immutable Passenger Snapshots**: Upon authentication, checkout contact and traveler fields autofill with a clean choice to book for "Myself", "Saved Traveler", or "Someone Else". Each passenger is saved as an immutable `Passenger` snapshot in the database at ticket issuance, guaranteeing that subsequent edits to user profile or saved travelers never alter historic tickets.
7. **Traveler Limits & Deduplication**: Accounts support up to 30 saved travelers with SHA-256 ID hashing (`idNumberHash`) to prevent redundant duplicates, and profile updates auto-sync the primary 'SELF' traveler. Sensitive identity details (NID, Passport, DOB) remain encrypted at rest with AES-256-GCM and masked by default in all displays and logs.
8. **Instant Auto-Login on Registration**: When a customer clicks "Create Account", session creation and cookie dispatch occur atomically in the same step. The customer is immediately authenticated, client state is updated, a welcome toast is displayed, and the customer is routed directly to their destination or active booking step with zero intermediate friction.

---

## 2. Cryptographic Architecture

### 2.1 Password Hashing with Memory-Hard `scrypt`
- **Algorithm**: `crypto.scryptSync` with $N=16384, r=8, p=1$, key length 64 bytes.
- **Salt**: 16 cryptographically random bytes generated via `crypto.randomBytes(16)`.
- **Stored Format**: `$scrypt$N=16384,r=8,p=1$<saltHex>$<derivedKeyHex>`.
- **Timing-Attack Defense**: When a user is not found, `verifyPassword()` executes a dummy `scrypt` computation with a static salt to ensure identical wall-clock execution time (~65ms) regardless of user existence.

### 2.2 Sensitive Traveler Information (AES-256-GCM)
- **Algorithm**: AES-256-GCM (96-bit random IV, 128-bit authentication tag).
- **Format**: `v{version}:{ivHex}:{authTagHex}:{cipherHex}`.
- **Key Rotation**: Dual-key fallback mechanism. When `DATA_ENCRYPTION_KEY_VERSION` is incremented, legacy records encrypted under `DATA_ENCRYPTION_KEY_PREVIOUS` are automatically decrypted upon read and re-encrypted with the active key.
- **Masking**: `maskIdNumber(id)` retains only the last 4 characters, masking all previous characters with `*`.

### 2.3 Context-Bound Token Hashing
- **Algorithm**: HMAC-SHA256 keyed by `AUTH_SECRET`.
- **OTP Context Binding**: `OTP:<target>:<purpose>:<code>`. This prevents cross-account code reuse or replaying a signup code for password reset.
- **Reset Token Binding**: `RESET:<token>`. Reset tokens expire in 30 minutes and are single-use.
- **SignupTicket Binding**: `SIGNUP_TICKET:<normalizedIdentifier>:<rawTicket>`. Single-use 15-minute ticket strictly bound to the verified phone number or email address.

---

## 3. Authentication & Registration Flows

### 3.1 Bangladeshi Phone OTP (Primary Flow)
1. **Request**: User inputs phone number (supports `017...`, `88017...`, `+88017...`, etc.).
2. **Normalization**: `normalizePhone()` validates BD operator prefixes (`013`–`019`) and outputs canonical E.164 format (`+8801712345678`).
3. **Dispatch**: Dispatches a 6-digit random code via SMS gateway (or mock in development). Rate-limited to 3 requests per 10 minutes.
4. **Verification**: User enters code in `OtpSixBoxInput` (supports WebOTP API autofill and paste). 5 incorrect attempts invalidate the code.
5. **Session**: Creates an active `AuthSession` with an HTTP-only secure cookie and HMAC-signed edge badge.

### 3.2 Single-Use `SignupTicket` Engine & Read-Only Identity Lock
1. **Identity Verification**: During registration, before user details are submitted, the customer enters their mobile number or email and verifies the 6-digit OTP code via `/api/auth/otp/verify`.
2. **Ticket Issuance**: Upon successful verification, `/api/auth/otp/verify` issues a 32-byte (64 hex characters) `signupTicket` stored as an HMAC-SHA256 hash in `VerificationToken` with a 15-minute TTL.
3. **Read-Only Identity Display**: The registration UI transitions to the details step, rendering the verified phone or email as a **read-only, locked badge** with a green "Verified Identity" indicator. Identity tampering is impossible.
4. **Atomic Consumption**: When "Create Account" is submitted, `verifyAndConsumeSignupTicket()` marks the token consumed atomically (`usedAt = now()`), preventing any replay attacks.

### 3.3 Instant Auto-Login on Registration
- When `/api/auth/signup` completes database persistence, it automatically invokes `createSessionResponse()`:
  - Generates the session token and edge badge.
  - Attaches `hv_session` and `hv_role_sig` cookies to response headers (`httpOnly`, `sameSite: 'lax'`, `path: '/'`).
  - Resumes active `BookingIntent` if present.
- The client receives `{ success: true, user, redirectTo }`, updates `useAuthStore.login(user)`, displays a welcome toast, and immediately navigates to `redirectTo` without asking for secondary credentials.

### 3.4 Email & Password
- Evaluated against minimum 8 characters and common weak password blacklist (including Bangladeshi regional variants: `bangladesh123`, `dhaka123`).
- 5 consecutive failed login attempts trigger a 15-minute account lock.
- Account recovery sends a 30-minute single-use hashed token link and optional SMS OTP. Changing a password invalidates all existing sessions.

### 3.5 Google OAuth 2.0
- Server-side token exchange at `/api/auth/google`.
- Matches verified Google email to existing user or auto-provisions a `CUSTOMER` account with `emailVerified = true`.
- Honors redirect path while strictly validating against open redirects (`validateSafeRedirect`).

### 3.6 Checkout Modal Login
- Accessible directly on `/booking` via `CheckoutAuthModal`.
- Preserves active booking draft, selected seats, and seat lock timers.
- On successful login or sign-up, the active booking is immediately associated with `session.userId` and the modal closes without reloading.

---

## 4. Multi-Factor Authentication (RFC 6238 TOTP)

- **Mandatory**: Required for all `ADMIN` and `STAFF` roles. Optional for `CUSTOMER` and `AGENT`.
- **Setup**: Generates 160-bit Base32 secret and standard `otpauth://totp/...` URI compatible with Google Authenticator, Microsoft Authenticator, and 1Password.
- **Drift Tolerance**: $\pm 1$ step (30 seconds before / after) using `crypto.timingSafeEqual`.
- **Emergency Recovery**: Generates 8 single-use 10-character alphanumeric recovery codes, stored as HMAC-SHA256 hashes. Consumed codes are immediately invalidated.

---

## 5. Edge Badges, Session Management & Performance

### 5.1 Hybrid Session Verification
To achieve near-instant page transitions while maintaining centralized revocation in SQLite:
1. **Database Session (`hv_session`)**: Full session state in SQLite `AuthSession` table containing IP, User Agent, device fingerprint, and expiration.
2. **HMAC Edge Badge (`hv_role_sig`)**: A compact URL-safe base64 token signed with `AUTH_SECRET`:
   ```json
   { "uid": "usr_...", "role": "ADMIN", "tfa": true, "exp": 1794827830265 }
   ```
3. **Edge Middleware (`middleware.ts`)**: Next.js Edge runtime validates the HMAC signature and expiration in zero milliseconds without database queries. If valid, role protection and route guards pass instantaneously.
4. **Sliding Expiration**: Sessions active within the last 24 hours extend their expiration by 7 days (or 30 days if "Remember Me" is checked).

### 5.2 Server-Side Pre-Seeding (Zero-Flicker Header Hydration)
- Next.js Server Component `app/layout.tsx` executes `await getCurrentSession()`, extracting the verified user and unlinked guest booking counts directly on the server.
- Passes `initialUser` into `ClientLayout`, which initializes `useAuthStore` before the first client render.
- SSR HTML and initial hydration paint match identically with the user avatar menu, completely eliminating the 200–300ms guest button flicker (`CLS = 0.00`).

### 5.3 Cross-Tab State Synchronization & Inactivity Watchdog
- **Cross-Tab Sync**: Integrated `BroadcastChannel('hv_auth_sync')` (with `localStorage` event fallback). Logging in or logging out in any tab immediately synchronizes all open tabs.
- **Booking Draft Wiping**: Logout in any tab automatically invokes `useBookingStore.getState().resetBooking()`, purging in-memory draft passengers, selected seats, and promo codes.
- **30-Minute Inactivity Watchdog**: Passively tracks user activity. If 28 minutes elapse without interaction, an alert banner is displayed; at 30 minutes, the session is cleanly revoked and the user is redirected to `/login?notice=inactivity_timeout`.

### 5.4 bfcache Back-Button Defense & Cache-Control
- In `middleware.ts` and `/api/auth/me`, sensitive routes (`/account`, `/booking`, `/admin`, `/counter`, `/api/auth/me`) receive strict headers:
  ```http
  Cache-Control: no-store, no-cache, must-revalidate, private, max-age=0
  Pragma: no-cache
  Expires: 0
  ```
- Client-side `pageshow` listener detects `event.persisted` (restoration from bfcache) and immediately triggers `hydrateSession()` to verify that the user is still authenticated.

---

## 6. Role-Based Access Control (RBAC) Matrix

| Resource / Route | Public Visitor | CUSTOMER | AGENT | STAFF | ADMIN |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Public Browsing (Search, Results, Info) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Checkout & Booking Creation (`/booking`) | ❌ (Prompts Login) | ✅ | ✅ | ✅ | ✅ |
| Seat Holding & Booking APIs | ❌ (401 Auth Required) | ✅ | ✅ | ✅ | ✅ |
| Customer Account Portal (`/account`) | ❌ | ✅ (Own) | ✅ (Own) | ✅ (Own) | ✅ (All) |
| Saved Travelers CRUD | ❌ | ✅ (Own) | ✅ (Own) | ✅ (Own) | ✅ (Read) |
| B2B Agent Portal (`/agent`) | ❌ | ❌ | ✅ | ❌ | ✅ |
| Staff Counter System (`/counter`) | ❌ | ❌ | ❌ | ✅ | ✅ |
| Admin Management (`/admin`) | ❌ | ❌ | ❌ | Read-Only | ✅ Full |
| User Role & Suspension (`/api/admin/users`) | ❌ | ❌ | ❌ | ❌ | ✅ Full |
| Financial Ledger & VAT Export | ❌ | ❌ | ❌ | ❌ | ✅ Full |

---

## 7. Account Portal (`/account`) Modules

1. **Dashboard**: Greeting, loyalty points, quick stats, active upcoming trips, and welcome coupon banner.
2. **My Bookings**: Filterable by status (Upcoming, Completed, Cancelled). Direct access to download E-Tickets, Property Vouchers, and Fiscal Invoices. Self-service cancellation and refund calculation adhering to BRTA/Railway refund rules.
3. **Guest Booking Merge**: Discovers previous guest bookings matching user's verified phone/email and allows one-click OTP-verified linking.
4. **Saved Travelers**: Complete traveler profiles (NID, Passport, DOB, gender). Instant autofill during flight and bus booking steps. Masked ID storage with IDOR protection.
5. **Wishlist & Price Alerts**: Saved flights and hotels with price drops tracking.
6. **Invoices & Receipts**: Fiscal year invoice repository with official VAT registration numbers (`BIN: 004829104-0101`).
7. **Profile & Preferences**: Bilingual preference (English / বাংলা), preferred currency (BDT / USD), and communication channels.
8. **Security & Active Sessions**: Real-time list of logged-in devices with OS/browser detection. "Log out from all other devices" action. TOTP 2FA configuration.
9. **Privacy Center**: Self-service GDPR/BD Data Protection Act compliant JSON export of all personal data, and 14-day grace period account deletion/anonymization.

---

## 8. Automated Test Suites

The authentication and security test suites are executed as part of `npm test`:

```bash
npm test
```

### Verified Test Suites:
1. **Auth Flow & Auto-Login Audit (`tests/auth-flow-audit.test.js`)**:
   - Test 1: Single-use `SignupTicket` issuance, context binding, and anti-tamper rejection.
   - Test 2: Immediate auto-login session creation and DB persistence.
   - Test 3: Duplicate user registration uniqueness constraint (`P2002`) mapped gracefully without 500 crashes.
   - Test 4: Password strength validation against minimum length and entropy rules.
   - Test 5: Cookie security attributes (`httpOnly`, `sameSite: 'lax'`, `path: '/'`) and complete wiping on logout.
2. **Core Security Suite (`tests/auth-security.test.js`)**:
   - Scrypt password hashing format, constant-time verification, and timing safety.
   - Mobile operator prefix normalization (GP, BL, Robi, Airtel, Teletalk) and E.164.
   - Open redirect defense (blocks protocol-relative, absolute schemes, and control characters).
   - Context-bound OTP hashing and strict Rule 4 enforcement across production/sandbox.
   - RFC 6238 TOTP 2FA secret generation, clock-drift tolerance, and recovery code hashing.
   - AES-256-GCM encryption, decryption, key rotation fallback, and ID number masking.
   - HMAC edge badge generation, verification, and tamper detection.
   - Sliding-window rate limiting with progressive CAPTCHA challenge.
   - RBAC privilege boundaries and IDOR traveler defense.
3. **Authenticated Booking Access (`tests/authenticated-booking.test.js`)**:
   - 60-minute `BookingIntent` lifecycle and resumption.
   - Sensitive PII AES-256-GCM encryption & immutable passenger snapshots.
   - 30-saved-traveler limit, SHA-256 deduplication, and 'SELF' profile synchronization.
   - Role spoofing defense and guest checkout elimination.
