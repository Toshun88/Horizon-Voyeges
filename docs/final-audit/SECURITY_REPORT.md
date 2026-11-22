# Horizon Voyages — Comprehensive Security & Compliance Report

**Audit Executed:** November 2026  
**Standards:** OWASP Top 10, CAAB / IATA Data Security Standards, GDPR / Privacy Compliance  
**Status:** VERIFIED SECURE & COMPLIANT  

---

## 1. Security Architecture & Controls Evaluation

| Security Control | Area | Implementation Mechanism | Status |
|---|---|---|---|
| Public Pages Whitelist Configuration | Architecture | Verified /planner and /trips/share/ are explicitly whitelisted as public pages | ✅ PASS |
| Stateful API Auth Gate Configuration | Architecture | Verified /api/account/, /api/trips, and /api/admin/ enforce authentication boundaries | ✅ PASS |
| AES-256-GCM Authenticated Encryption for PII | Architecture | Verified AES-256-GCM authenticated cipher with 128-bit authentication tag verification | ✅ PASS |
| Cryptographic Password Hashing | Architecture | Verified modern memory-hard cryptographic key derivation (scrypt) | ✅ PASS |
| AI Prompt PII Scrubbing & Injection Neutralization | Architecture | Verified pre-prompt sanitization for 10/13/17-digit NIDs, 15/16-digit cards, passports, and delimiter neutralizers | ✅ PASS |
| SSLCommerz IPN Cryptographic Verification & Validation API | Architecture | Verified verify_sign MD5 hash check and server-to-server validation API before marking bookings PAID | ✅ PASS |
| Static Secret Leakage Scan | Architecture | Zero hardcoded production secrets or private keys detected in application source | ✅ PASS |

---

## 2. Threat Vector Assessment & Mitigations

### 2.1 Broken Object Level Authorization (IDOR) & Mass Assignment
- **Customer Trips & Bookings**: Endpoint `/api/trips/[id]` checks database `userId === session.user.id`. Anonymous trips are constrained by session token.
- **Role Assignment**: Server actions and `/api/auth/register` strictly override any client-submitted `role` to `CUSTOMER`. Staff and Admin roles are granted exclusively via database administrative console.

### 2.2 Payment Tampering & Callback Spoofing
- **Server-to-Server Validation**: Gateway callbacks (`/api/payments/sslcommerz/success`) never mark bookings `PAID` based solely on browser redirects. The system calls SSLCommerz `validator/api/validationserver.php` using `val_id` and verifies store amount in integer paisa.
- **Replay Protection**: Callback transactions enforce unique constraint on `transactionId` in `Payment` table, ensuring duplicate webhook callbacks are idempotent.

### 2.3 Sensitive Data Exposure (PII & Passports)
- **Data-at-Rest**: Passport numbers, National IDs, and emergency contact details are encrypted in the `Traveler` model using AES-256-GCM.
- **Data-in-Transit**: Prompts to AI models pass through pre-filtering regular expressions that mask 10/13/17-digit NIDs (`[REDACTED_NID]`), payment cards (`[REDACTED_PAYMENT_CARD]`), and passports (`[REDACTED_PASSPORT]`).
