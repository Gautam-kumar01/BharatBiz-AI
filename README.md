# BharatBiz AI — Indore Multilingual Issue-to-Action Loop

**BUILD 2036 Hackathon Prototype** · Frontier: *The Rise of New India (Indore & Madhya Pradesh)*

> **Honest Prototype Disclaimer:** BharatBiz AI is a hackathon prototype using synthetic/demo records and simulated municipal departments. It is **not** an official Indore Municipal Corporation (IMC) service, does not dispatch field workers, and should not be used for life-safety emergencies (dial **112**).

---

## 1. Problem & Core Verifiable Loop

Street-level civic issues (potholes, overflowing waste points, broken streetlights) hurt both residents and neighborhood MSMEs, while reporting often lacks structure or transparent follow-up. **BharatBiz AI** implements a verifiable, privacy-aware loop:

```mermaid
flowchart LR
  A["Resident Report (EN / HI / Hinglish + Voice + Photo)"] --> B["API Validation, Rate Limit & Gibberish Guard"]
  B --> C["Gemini Flash Vision & Triage + Deterministic Fallback"]
  C --> D["Human Operator Console (Auth + FSM + Duplicate Review)"]
  D --> E["Neon PostgreSQL + Audited Status Events"]
  E --> F["Public 5-Stage Tracker (Coarse Locality Only, Zero PII)"]
```

---

## 2. Implemented Features (P0 & P1)

### Resident Experience (`/`, `/report`, `/track`)
- **Bilingual UI (English & Hindi)** with zero-hydration-mismatch toggle and **Hinglish/Hindi/English** input support.
- **3 P0 Categories** (`Road Damage`, `Waste / Sanitation`, `Streetlight / Public Lighting`) + *"Help me classify it"* AI mode.
- **Voice-to-Text (P1)** via Web Speech API (`hi-IN` / `en-IN`) with an editable transcript step.
- **Civic & Legal Responsibility Notice + Gibberish Guard**: Prevents keyboard-mashing/spam descriptions on both client and server.
- **AI Photo Relevance & Document Check (`POST /api/verify-photo`)**: Uses `gemini-flash-latest` Vision (with deterministic visual/filename fallback) to reject personal documents (e.g., IDs/bills/forms) or unrelated images that do not match the selected category.
- **GPS Auto-Detect + Locality Matching**: Explicit user-triggered browser geolocation automatically matches the nearest Indore locality while keeping exact GPS coordinates staff-only.
- **Editable AI Review Card & Skip AI**: Side-by-side original text, confidence indicator, duplicate candidate hints, and a **Skip AI suggestions** option.
- **SMS Confirmation & Public 5-Stage Roadmap (`/track/[code]`)**: Optional `+91` mobile number triggers an SMS via Fast2SMS/Twilio (or an explicitly labeled simulated demo SMS preview), returning a non-guessable `BBZ-XXXX-XXXX` code. The public tracker displays a **5-stage progress roadmap** (Completed ✓ / Current / Pending), **Print Receipt**, **Share Link**, and **Resolution Feedback**.

### Operator & Decision-Maker Experience (`/operator`, `/overview`, `/impact`)
- **Authenticated Operations Console (`/operator`)**: Protected by HMAC-SHA256 signed `HttpOnly` session cookies, finite state machine (`ALLOWED_TRANSITIONS`) validation, duplicate `Link`/`Dismiss` controls, preset quick-update chips, visually separated **Staff-Only Internal Notes**, and **CSV Export (P1)**.
- **Locality Overview (`/overview`)**: Live category, status, 4-day trend, and coarse Indore locality counts labeled **Sample Demo Data**.
- **Impact, Architecture & MP Roadmap (`/impact`)**: Live DB/AI health status, MSME civic connection, and Indore → Ujjain → Bhopal → Jabalpur/Gwalior expansion plan.

---

## 3. Setup & Environment Variables

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

### `.env` Configuration
| Variable | Purpose | Fallback if Unset |
|---|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string | Local `.data/bharatbiz-db.json` file store |
| `GEMINI_API_KEY` | Enables live `gemini-flash-latest` triage & Vision photo check | Deterministic rules & visual heuristic fallback |
| `FAST2SMS_API_KEY` | Optional real SMS confirmation dispatch | Simulated demo SMS preview |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` | Optional Twilio SMS dispatch | Simulated demo SMS preview |
| `SESSION_SECRET` | Signs operator `HttpOnly` cookies | Built-in dev secret (rotate for prod) |
| `DEMO_OPERATOR_PASS` | Demo operator password (never commit real secrets) | Seeded demo password |

---

## 4. Security, Privacy & CI/CD

- **Public vs. Internal Separation**: `toPublicProjection()` strips `internal_notes`, `exact_lat`/`exact_lng`, `reporter_phone_masked`, and raw uploaded attachments from `/api/track/[code]`.
- **Input & Upload Controls**: Magic-byte image verification (JPG/PNG/WebP ≤ 2 MB), sliding-window rate limiting, and server-side FSM transition checks.
- **CI/CD Pipeline**: [ci-cd.yml](file:///d:/BharatBiz%20AI/.github/workflows/ci-cd.yml) runs `tsc --noEmit`, `eslint`, `next build`, and live API/route smoke tests on every push/PR to `main`/`master`.

---

## 5. 3-Minute Live Demo Flow
1. **Landing (`/`)**: Show the circular BharatBiz AI brand, live Neon PostgreSQL counters, and **Indore Locality Explorer**.
2. **Report (`/report`)**: Select *Waste / Sanitation*, use a Hinglish/Voice sample, upload a matching photo (or show AI Vision rejecting an unrelated photo), click **Use my current location**, inspect the **AI Review Card** + duplicate hint, optionally enter a phone number for the **SMS preview**, and submit to get a `BBZ-XXXX-XXXX` code.
3. **Operator (`/operator`)**: Sign in with the demo reviewer account, verify the AI suggestion, assign *Sanitation & Solid Waste (Demo)*, add a staff-only note, and advance the status.
4. **Tracker (`/track/[code]`) & Impact (`/impact`)**: Refresh the public tracker to watch the 5-stage roadmap tick forward without exposing staff notes or exact GPS, then close on `/impact` with the MP regional roadmap.
