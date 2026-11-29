<div align="center">
  <img src="./public/bharatbiz-logo.png" alt="BharatBiz AI Logo" width="84" />
  <h1>BharatBiz AI — Indore Multilingual Issue-to-Action Loop</h1>
  <p>
    <strong>BUILD 2036 Hackathon Prototype</strong> · Frontier: <em>The Rise of New India (Indore &amp; Madhya Pradesh)</em>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19.3.0-149ECA?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/PostgreSQL-Neon_Serverless-00E599?logo=postgresql&logoColor=black" alt="Neon PostgreSQL" />
    <img src="https://img.shields.io/badge/AI-Gemini_Flash_Vision-4285F4?logo=googlegemini&logoColor=white" alt="Gemini Flash Vision" />
    <img src="https://img.shields.io/badge/SMS-Twilio_REST_API-F22F46?logo=twilio&logoColor=white" alt="Twilio SMS" />
  </p>
</div>

> **Honest Prototype Disclaimer:** BharatBiz AI is a hackathon prototype using synthetic/demo records and simulated municipal departments. It is **not** an official Indore Municipal Corporation (IMC) service, does not dispatch field workers, and should not be used for life-safety emergencies (dial **112**).

---

## 1. Problem & Core Verifiable Loop

Street-level civic issues (potholes, overflowing waste points, broken streetlights) disrupt both residents and neighborhood MSMEs, while traditional reporting lacks structure, multilingual accessibility, and transparent follow-up. **BharatBiz AI** implements an end-to-end, verifiable, privacy-preserving loop across **24 Indore localities**:

```mermaid
flowchart LR
  A["Resident Report<br/>(EN / HI / Hinglish + Voice + Photo + Auto-GPS)"] --> B["API Validation, Rate Limit<br/>&amp; Gibberish Guard"]
  B --> C["Gemini Flash Vision &amp; Triage<br/>+ Deterministic Fallback"]
  C --> D["Admin-Provisioned Area Console<br/>(Scoped RBAC + FSM + Audit Logs)"]
  D --> E["Neon PostgreSQL<br/>(or Local JSON Fallback)"]
  E --> F["Public 5-Stage Tracker<br/>(Coarse Locality Only, Zero PII)"]
  C --> G["Twilio SMS Confirmation<br/>&amp; Gmail SMTP Alerts"]
```

---

## 2. Implemented Features

### Resident Experience (`/`, `/report`, `/track`, `/track/[code]`)
- **Bilingual UI (English & Hindi)** using hydration-safe state (`useSyncExternalStore`) alongside **English / Hindi / Hinglish** input support.
- **3 Core Civic Categories** (`road_damage`, `waste_sanitation`, `streetlight`) plus a *"Help me classify it"* AI classification mode.
- **Voice-to-Text (`hi-IN` / `en-IN`)** via the browser Web Speech API with an editable transcript review step.
- **Civic & Legal Responsibility Notice + Gibberish Guard:** Blocks keyboard-mashing, repeated-character spam, and invalid submissions on both client and server.
- **AI Photo Relevance & Document Check (`POST /api/verify-photo`):** Uses `gemini-flash-latest` Vision (with deterministic fallback) to reject personal IDs/documents/bills and unrelated photos that do not match the selected issue category.
- **One-Tap GPS & Locality Matching:** Explicit user-triggered browser geolocation matches the nearest Indore locality across **24 localities** while storing exact `lat, lng` privately for area staff only.
- **Twilio SMS Confirmation (`src/lib/sms.ts`):** Optional `+91` mobile number triggers a bilingual confirmation SMS via the **Twilio Messages REST API** (supporting `TWILIO_FROM_NUMBER` or `TWILIO_MESSAGING_SERVICE_SID`, with Fast2SMS fallback and an honest simulated preview mode if keys are unset), returning a clickable tracking link and non-guessable `BBZ-XXXX-XXXX` code.
- **Privacy-Safe 5-Stage Public Tracker (`/track/[code]`):** Displays live progress across stages (`Completed ✓` / `Current` / `Pending`), **Print Receipt**, **Share Link**, and **Resolution Feedback** with zero PII exposed.

### Admin & Scoped Operator Console (`/operator`, `/overview`, `/impact`)
- **Admin-Only Provisioning (`ADMIN_EMAIL` / `ADMIN_PASSWORD`):** Public self-signup is disabled. Only the root Admin can create, suspend, re-enable, or delete area operators (`POST / PATCH / DELETE /api/admin/operators`).
- **3 Granular Non-Admin RBAC Roles** (Area-Scoped, Zero Privilege Escalation):
  - **Municipal Head (`municipal_head`):** Review, route, assign teams, update status, and resolve/close cases in their assigned Indore area only.
  - **Field Operator (`field_operator`):** Advance active cases in their assigned area (cannot reopen or reject closed cases).
  - **Area Inspector (`inspector`):** Inspect exact GPS coordinates/photos and add Staff-Only Notes in their assigned area (cannot change ticket status).
- **Branded Onboarding Email & 6-Digit OTP Reset:** Sends HTML emails with inline **BharatBiz AI** logo (`cid:bharatbiz-logo`) and portal sign-in link via Gmail SMTP (`nodemailer`), plus `/api/operator/reset-password/*` 6-digit email OTP password reset.
- **Admin Overview & Exports (`/api/admin/overview`):** Real-time 24-area coverage table, live security audit log, and **CSV Exports** (Queue CSV + Audit Log CSV).
- **Locality Overview (`/overview`) & Impact Roadmap (`/impact`):** Live category, status, and 4-day trend visualizations alongside the MP expansion roadmap (`Indore → Ujjain → Bhopal → Jabalpur & Gwalior`).

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| **Framework & UI** | Next.js `16.4.6` (App Router, `cacheComponents`, `partialPrefetching`), React `19.3.0`, TypeScript `5`, Tailwind CSS `v4`, `lucide-react` |
| **AI & Browser APIs** | Google Gemini API (`gemini-flash-latest` Vision + triage with deterministic fallback), Web Speech API (`hi-IN` / `en-IN`), Browser Geolocation API |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) with audited status event logs and automatic local JSON fallback for zero-config demos |
| **Messaging** | Twilio SMS REST API (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` / `TWILIO_MESSAGING_SERVICE_SID`), Fast2SMS fallback, Gmail SMTP (`nodemailer`) |
| **Security & Auth** | Signed `HttpOnly` staff session cookies (`SESSION_SECRET`), role + locality-scoped RBAC, finite-state-machine (FSM) status guards, per-IP rate limiting, HTTP security headers |
| **CI/CD & Hosting** | ESLint `9`, GitHub Actions (`.github/workflows/ci-cd.yml`), Vercel (`next build --webpack`) |

---

## 4. Project Structure

```text
src/
├── app/
│   ├── page.tsx                              # Landing page & recent civic snapshot
│   ├── report/page.tsx                       # 5-step multilingual report & Twilio SMS confirmation flow
│   ├── track/page.tsx & track/[code]/page.tsx# Public 5-stage tracker, receipt & feedback
│   ├── overview/page.tsx                     # Live Indore locality analytics & trends
│   ├── impact/page.tsx                       # MP district expansion roadmap
│   ├── operator/page.tsx                     # Admin & area-scoped operator console
│   └── api/
│       ├── health/route.ts                   # Service, DB, AI & SMS provider health status
│       ├── reports/route.ts                  # Report submission, validation & SMS dispatch
│       ├── triage/route.ts                   # Multilingual AI triage + deterministic fallback
│       ├── verify-photo/route.ts             # Vision photo relevance & PII/doc rejection
│       ├── track/[code]/route.ts             # Public PII-stripped report projection
│       ├── overview/route.ts                 # Public locality statistics
│       ├── recent/route.ts                   # Recent anonymized public feed
│       ├── admin/operators/route.ts          # Admin operator provisioning CRUD
│       ├── admin/overview/route.ts           # Admin audit logs, coverage & CSV data
│       └── operator/
│           ├── session/route.ts              # Staff sign-in / session / sign-out
│           ├── reports/route.ts              # Area-scoped operator queue
│           ├── reports/[id]/route.ts         # FSM status updates & staff notes
│           └── reset-password/               # 6-digit email OTP request & confirm
├── components/                               # AppShell, SiteHeader, LanguageContext, StatusBadge
└── lib/
    ├── constants.ts                          # 24 Indore localities, categories, RBAC & FSM rules
    ├── email.ts                              # Nodemailer Gmail SMTP & branded HTML templates
    ├── i18n.ts                               # English & Hindi dictionary
    ├── security.ts                           # Cookie signing, rate limiter, sanitizers & gibberish guard
    ├── sms.ts                                # Twilio REST API, Fast2SMS & simulated demo fallback
    ├── store.ts                              # Neon PostgreSQL queries + local fallback store
    ├── triage.ts                             # Gemini triage/vision + deterministic civic classifier
    └── types.ts                              # Shared TypeScript interfaces
```

---

## 5. Local Setup & Environment Variables

```bash
git clone https://github.com/Gautam-kumar01/BharatBiz-AI.git
cd BharatBiz-AI
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000` in your browser.

### `.env` Configuration

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string (auto-creates tables + seeds 6 demo records; falls back to local JSON if unset) |
| `GEMINI_API_KEY` | Enables live `gemini-flash-latest` triage & Vision photo checks (deterministic fallback if unset) |
| `SESSION_SECRET` | Signs `HttpOnly` staff session cookies (use 32+ random characters in production) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Root Admin credentials for `/operator` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Gmail SMTP (`smtp.gmail.com`, `465`, Gmail address, and a **16-char Google App Password**) |
| `NEXT_PUBLIC_APP_URL` | Public base URL (e.g. `http://localhost:3000` or your Vercel URL) for clickable tracking links in SMS & emails |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID (`AC...`) for real SMS confirmations |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token (32-char secret) |
| `TWILIO_FROM_NUMBER` | E.164 Twilio phone number (e.g. `+1XXXXXXXXXX`) |
| `TWILIO_MESSAGING_SERVICE_SID` | Optional Twilio Messaging Service SID (`MG...`) used if `TWILIO_FROM_NUMBER` is omitted |
| `FAST2SMS_API_KEY` | Optional Fast2SMS fallback key if Twilio is not configured |

> **Twilio Trial Note:** On a free Twilio trial account, verify destination `+91` numbers under **Twilio Console → Phone Numbers → Manage → Verified Caller IDs** before testing live SMS delivery.

---

## 6. Security, Privacy & CI/CD

- **HTTP Security Headers ([next.config.ts](./next.config.ts)):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(self), geolocation=(self)`.
- **Public vs. Internal Data Separation:** `toPublicProjection()` strips `internal_notes`, `exact_lat`/`exact_lng`, `reporter_phone_masked`, and raw uploaded attachments from `/api/track/[code]`.
- **CI/CD Pipeline ([ci-cd.yml](./.github/workflows/ci-cd.yml)):** Runs `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and live route/API smoke checks (`/api/health`, `/api/overview`, `/`, `/report`, `/track/BBZ-4821-XK92`) on pushes and PRs to `main`/`master`.

---

## 7. Deploy to Vercel

1. Import `https://github.com/Gautam-kumar01/BharatBiz-AI` in [vercel.com/new](https://vercel.com/new).
2. Add your `.env` variables in **Vercel Project Settings → Environment Variables** (set `NEXT_PUBLIC_APP_URL` to your deployed `https://...vercel.app` domain).
3. Deploy with the build command `npm run build` (`next build --webpack`).
