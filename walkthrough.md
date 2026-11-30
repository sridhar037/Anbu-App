# Security Summary

This security audit covers the **ANBU (அன்பு)** matchmaking application backend (`server.ts`, `src/server/routes.ts`, `src/middleware/auth.ts`, `src/lib/firebase-admin.ts`, `src/lib/fcm.ts`, `src/server/ws.ts`), database persistence (`src/db/schema.ts` on Cloud SQL PostgreSQL + Drizzle ORM), and React client (`src/context/AnbuContext.tsx`, `src/screens/*`).

### Key Findings & Remediations Applied

1. **Under-18 Access Control Enforcement (`CRITICAL` — Fixed)**
   - **Finding**: Previously, `/api/me/age-confirm` validated age `>= 18` during submission, but matchmaking, discovery, likes, chat, moments, and AI endpoints only checked `requireAuth`—not whether `isAgeConfirmed` and `dateOfBirth` (`>= 18`) were confirmed server-side.
   - **Fix**: Added `requireAdultConfirmed` middleware in `src/server/routes.ts` validating `req.dbUser.isAgeConfirmed === true`, non-null `dateOfBirth`, and `calcAge(dateOfBirth) >= 18`, applied across `/api/me/profile`, `/api/me/photos*`, `/api/me/interests`, `/api/me/preferences`, `/api/me/personality`, `/api/discover*`, `/api/likes/received`, `/api/matches*`, `/api/messages*`, `/api/moments*`, `/api/ai/*`, and `/api/functions/anbu-match-ai`.

2. **Media & Attachment URL Sanitization (`HIGH` — Fixed)**
   - **Finding**: Photo uploads, voice intro URLs, chat attachments, and moment images accepted raw strings without strict protocol/MIME validation, creating potential stored XSS (`javascript:` / `data:text/html`) or arbitrary external URI risk.
   - **Fix**: Added `isSafeMediaUrl(url, kind)` in `src/server/routes.ts` allowing only strictly typed image/audio data URIs (`data:image/jpeg|png|webp|gif;base64,...`, `data:audio/webm|ogg|mp4|mpeg|wav;base64,...`), safe relative app image paths (`/src/assets/images/...`), or `https://` URLs.

3. **Block / Report / Unmatch Isolation (`HIGH` — Fixed)**
   - **Finding**: Reporting a user with `alsoBlock: true` inserted into `blocks`, but left existing active `matches` rows open, and `GET /api/moments` did not exclude mutually blocked or suspended authors. Self-reporting and self-passing were also permitted.
   - **Fix**: Updated `POST /api/safety/report` to reject self-reports and automatically transition any mutual match to `unmatched`; updated `POST /api/discover/pass` with self-pass, existence, and duplicate checks; updated `GET /api/moments` to exclude `isSuspended = true` and mutually blocked users.

4. **Account Deletion Cleanup (`MEDIUM` — Fixed)**
   - **Finding**: `DELETE /api/account/delete` deleted PostgreSQL rows via cascade, leaving the Firebase Auth user intact.
   - **Fix**: Added best-effort `adminAuth.deleteUser(uid)` after cascading PostgreSQL deletion (requires valid `FIREBASE_SERVICE_ACCOUNT_JSON` / Identity Toolkit Admin IAM permissions).

5. **Firebase Admin SDK & Credential Hygiene (`MEDIUM` — Verified / Flagged)**
   - Removed all unused/deprecated `OTP_PROVIDER_API_KEY` and `FCM_SERVER_KEY` references; all push notifications use Firebase Cloud Messaging HTTP v1 (`adminMessaging.sendEachForMulticast`) server-side only.
   - Zero private secrets exist under `VITE_*` client environment variables.
   - **Unverified Runtime Credentials**: In diagnostic shell execution (without AI Studio runtime secret injection), `FIREBASE_SERVICE_ACCOUNT_JSON` was absent, causing Application Default Credentials fallback to target project `994955002119` instead of `ardent-snowfall-d4cnq`, failing live `adminAuth.listUsers(1)` (`auth/internal-error`), Firestore (`5 NOT_FOUND` — app currently uses Cloud SQL PostgreSQL, not Firestore), and FCM HTTP v1 dry-run (`messaging/mismatched-credential`). Added `verifyFirebaseAdminHealth()` and RBAC-protected `GET /api/admin/firebase-health` so administrators can inspect live credential health safely without exposing secrets.

6. **Dependency Vulnerability Audit (`bun audit`)**
   - Ran `bun audit` against `/bun.lock` and identified **5 advisories** (1 High, 3 Moderate, 1 Low):
     - **High**: `@grpc/grpc-js <1.13.6` (prototype pollution via unvalidated proto path, transitive via `firebase` / `firebase-admin` / `@google-cloud/*`).
     - **Moderate**: `esbuild <=0.24.2` (dev server CORS bypass, dev-only via `vite` / `tsx`), `glob >=10.2.0 <10.5.0` (command injection via CLI), `minimatch <3.1.4` (ReDoS).
     - **Low**: `@grpc/grpc-js <1.14.0` (memory exhaustion from malformed HTTP/2 headers).
   - **Action / Mitigation**: `esbuild` affects local dev only; no runtime shell invocation uses `glob` CLI or untrusted `minimatch` patterns. Schedule coordinated `firebase` + `firebase-admin` + `vite` major/minor upgrades in staging before Play Production release.

---

## PoC Verification

All verification checks below were executed against the compiled application and running Express server (`http://localhost:3000`):

1. **Unauthenticated & RBAC Boundary PoCs (HTTP 401 Enforcement)**
   - `GET /api/discover` (no Bearer token) → **HTTP `401`**
   - `GET /api/admin/overview` (no Bearer token) → **HTTP `401`**
   - `GET /api/admin/firebase-health` (no Bearer token) → **HTTP `401`**
   - `DELETE /api/account/delete` (no Bearer token) → **HTTP `401`**

2. **Payment Webhook Signature PoC**
   - `POST /api/webhooks/razorpay` with `{}` and missing `x-razorpay-signature` → **HTTP `400`** (rejected before order mutation; verified HMAC-SHA256 using `crypto.timingSafeEqual` when `RAZORPAY_WEBHOOK_SECRET` is present).

3. **Secret & Branding Hygiene PoC**
   - `GET /api/config/public` → **HTTP `200`** returning only public weights, INR pricing tiers, interest catalog, and boolean integration readiness flags (zero private keys or connection strings).
   - Static `grep` across `src/`, `server.ts`, and `.env.example` confirmed zero legacy `VantageWork` strings and zero active uses of `OTP_PROVIDER_API_KEY` / `FCM_SERVER_KEY` (only negative absence checks in `verifyFirebaseAdminHealth`).

4. **18+ Gate & Mutual Matching Engine PoC (`npx tsx`)**
   - Verified `evaluateMutualEligibility` and `computeAnbuCompatibility` across 7 unit assertions:
     - Under-18 candidate (`age: 17`) → `eligible: false` (`18+ age requirement not met`).
     - Asymmetric gender preference → `eligible: false`.
     - Cross-state restriction when `crossStateMatching: false` → `eligible: false`.
     - Sister-state pairing (`Andhra Pradesh` ↔ `Telangana`) → `eligible: true`.
     - Mutual friendship vs romantic classification (`friendship` vs `romantic`) and weighted 7-factor sum (`100%`) verified (`UNIT_MATCH_TESTS_PASSED { score: 96, category: 'romantic' }`).
