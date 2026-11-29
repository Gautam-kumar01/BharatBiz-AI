# BharatBiz AI — Indore Multilingual Issue-to-Action Loop

**BUILD 2036 Hackathon Prototype** · Frontier: *The Rise of New India (Indore & Madhya Pradesh)*

> **Honest Prototype Disclaimer:** BharatBiz AI is a hackathon prototype using synthetic/demo records and simulated municipal departments. It is **not** an official Indore Municipal Corporation (IMC) service, does not dispatch field workers, and should not be used for life-safety emergencies (dial **112**).

---

## 1. Problem & Core Verifiable Loop

Street-level civic issues (potholes, overflowing waste points, broken streetlights) hurt both residents and neighborhood MSMEs, while reporting often lacks structure or transparent follow-up. **BharatBiz AI** implements a verifiable, privacy-aware loop across **24 Indore localities**:

```mermaid
flowchart LR
  A["Resident Report (EN / HI / Hinglish + Voice + Photo + Auto-GPS)"] --> B["API Validation, Rate Limit & Gibberish Guard"]
  B --> C["Gemini Flash Vision & Triage + Deterministic Fallback"]
  C --> D["Admin-Provisioned Area Console (RBAC + Scoped Roles + FSM)"]
  D --> E["Neon PostgreSQL + Audited Status Events"]
  E --> F["Public 5-Stage Tracker (Coarse Locality Only, Zero PII)"]
```

---

## 2. Implemented Features (P0 & P1)

### Resident Experience (`/`, `/report`, `/track`)
- **Bilingual UI (English & Hindi)** with zero-hydration-mismatch toggle (`useSyncExternalStore`) and **Hinglish/Hindi/English** input support.
- **3 P0 Categories** (`Road Damage`, `Waste / Sanitation`, `Streetlight / Public Lighting`) + *"Help me classify it"* AI mode.
- **Voice-to-Text (P1)** via Web Speech API (`hi-IN` / `en-IN`) with an editable transcript step.
- **Civic & Legal Responsibility Notice + Gibberish Guard**: Prevents keyboard-mashing/spam descriptions on both client and server.
- **AI Photo Relevance & Document Check (`POST /api/verify-photo`)**: Uses `gemini-flash-latest` Vision (with deterministic visual/filename fallback) to reject personal documents (e.g., IDs/bills/forms) or unrelated images that do not match the selected category.
- **Auto-Detect Exact GPS + Locality Matching**: Explicit user-triggered browser geolocation automatically matches the nearest Indore locality (out of **24 Indore areas**) and stores exact `lat, lng` privately for the area officer.
- **SMS Confirmation & Public 5-Stage Roadmap (`/track/[code]`)**: Optional `+91` mobile number triggers an SMS via Fast2SMS/Twilio (or simulated demo SMS preview), returning a non-guessable `BBZ-XXXX-XXXX` code. The public tracker displays a **5-stage progress roadmap** (Completed ✓ / Current / Pending), **Print Receipt**, **Share Link**, and **Resolution Feedback**.

### Admin & Scoped Operator Experience (`/operator`, `/overview`, `/impact`)
- **Admin-Only Access Control (`ADMIN_EMAIL` / `ADMIN_PASSWORD`)**: Public users cannot self-register. Only the Admin can provision, revoke, re-enable, or permanently **Delete** area operators (`POST/PATCH/DELETE /api/admin/operators`).
- **3 Granular Non-Admin Roles** (Zero Privilege Escalation):
  - **Municipal Head (`municipal_head`)**: Review, route, assign teams, update status, and resolve/close cases in their assigned Indore area only.
  - **Field Operator (`field_operator`)**: Advance active cases in their assigned area (cannot reject or reopen closed cases).
  - **Area Inspector (`inspector`)**: Inspect exact GPS/photos and add Staff-Only Notes in their assigned area (cannot change status or department).
- **Branded Assignment Email + 6-Digit Email OTP Password Reset**: Sends HTML emails with inline **BharatBiz AI** logo (`cid:bharatbiz-logo`) and full portal sign-in link via Gmail SMTP (`nodemailer`, using a 16-char Google App Password), plus `/api/operator/reset-password/*` 6-digit OTP reset.
- **Admin Audit & Indore Area Coverage (`/api/admin/overview`)**: Shows total problems, active operators, 24-area coverage table, live security audit log, and **CSV Exports** (Queue CSV + Audit Log CSV).
- **Locality Overview (`/overview`) & Impact Roadmap (`/impact`)**: Live category/status/4-day trend charts and MP expansion roadmap (`Indore → Ujjain → Bhopal → Jabalpur & Gwalior`).

---

## 3. Setup, Gmail SMTP & Vercel Deployment

```bash
npm install
cp .env.example .env
npm run dev
```

### `.env` Configuration
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string (auto-creates 3 tables + seeds 6 demo records) |
| `GEMINI_API_KEY` | Enables live `gemini-flash-latest` triage & Vision photo check (deterministic fallback if unset) |
| `SESSION_SECRET` | Signs `HttpOnly` staff session cookies (use 32+ random chars in prod) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Root Admin credentials for `/operator` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Gmail SMTP (`smtp.gmail.com`, `465`, your Gmail, and a **16-char Google App Password** — not regular password) |
| `FAST2SMS_API_KEY` or `TWILIO_*` | Optional real SMS confirmation (simulated preview if unset) |

### Security & CI/CD
- **HTTP Security Headers** ([next.config.ts](file:///d:/BharatBiz%20AI/next.config.ts)): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Public vs. Internal Separation**: `toPublicProjection()` strips `internal_notes`, `exact_lat`/`exact_lng`, `reporter_phone_masked`, and raw uploaded attachments from `/api/track/[code]`.
- **CI/CD Pipeline** ([ci-cd.yml](file:///d:/BharatBiz%20AI/.github/workflows/ci-cd.yml)): Runs `tsc --noEmit`, `eslint`, `npm run build`, and live API/route smoke checks on every push to `main`.

### Deploy to Vercel
1. Import `https://github.com/Gautam-kumar01/BharatBiz-AI` in [vercel.com/new](https://vercel.com/new).
2. Add the `.env` variables above in Vercel Project Settings → Environment Variables.
3. Click **Deploy** (`next build --webpack`).
