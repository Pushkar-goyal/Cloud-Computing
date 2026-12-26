# CloudWise — Cloud Service Model, Cost Advisor & Auto-Scaling Simulator

> **Cloud Hackathon 2026 (`25VA302` — Fundamental Cloud Computing) · Problem 2**
> Zero-cost academic simulation using the fictional **ABES Cloud Rate Card** (not real cloud provider market pricing).

---

## 1. Overview & Features

**CloudWise** is a full-stack cloud advisory web application covering Units 1, 2, and 3 of the syllabus:

- **Service Model Advisor (`/service-advisor`)** — Deterministic, rule-based recommendation engine across **IaaS**, **PaaS**, and **SaaS** with score charts, rationale, advantages/limitations, and rule-by-rule point breakdown.
- **Deployment Model Advisor (`/deployment-advisor`)** — Recommends **Public**, **Private**, **Hybrid**, or **Community Cloud** with trade-offs and "why others were not selected".
- **ABES Cloud Cost Calculator (`/cost-calculator`)** — Calculates monthly, hourly (`720 hrs/month`), and annual estimates using the fictional ABES Cloud Rate Card, saves reusable configs, and compares multiple stacks side by side.
- **24-Hour Auto-Scaling Simulator (`/autoscaling`)** — Simulates a deterministic 24-hour diurnal workload with CPU scale-up/scale-down thresholds, cooldown suppression, animated playback (`0.5x`–`4x`), cost vs static max baseline chart, and scaling event log.
- **ABES Cloud Rate Card Editor (`/rate-card`)** — Inspect, edit, or reset unit rates (`₹`) — use this to apply your roll-number **personal variant** values from the problem statement document.
- **Comparison Matrix (`/matrix`)** — Visual side-by-side tables and charts comparing service and deployment models.
- **History & Reports (`/reports`)** — Combined advisory report with JSON export and print-to-PDF support.
- **Evaluator Login Page (`/login`)** — Dedicated marking portal with HMAC-SHA256 bearer token auth, `scrypt` password hashing, student demo registration, and one-click evaluator test login (`evaluator@abes.ac.in` / `CloudWise@2026`).
- **Health Checks** — Both `GET /health` and `GET /api/health` return `{ status: "ok", roll_no, problem, commit, storageBackend, academicSimulation: true, timestamp }`.

---

## 2. Architecture Diagram

![CloudWise Architecture Diagram](docs/architecture-diagram.png)

- Downloadable files: [PNG](docs/architecture-diagram.png) · [PDF](docs/architecture-diagram.pdf)

```mermaid
flowchart LR
  User["Browser (Student / Evaluator)"] --> FE["React + Vite + Recharts UI\n(Vercel Free Tier)"]
  FE -->|"REST JSON /api/*"| BE["Express + TypeScript API\n(Render Free Tier)"]
  BE --> Health["GET /health & /api/health"]
  BE --> Engine["Advisory, Cost & Auto-Scaling\nEngines (Stateless)"]
  BE --> Repo["Repository Adapter\n(STORAGE_MODE=auto)"]
  Repo -->|"If MONGODB_URI set"| Mongo["MongoDB Atlas (Free M0)"]
  Repo -->|"Local fallback"| Json["Local JSON Store\nserver/data/cloudwise-db.json"]
```

---

## 3. Cloud Services Used (Zero-Cost Policy)

| Layer | Approved Free Service | Purpose |
| :--- | :--- | :--- |
| Frontend Hosting | **Vercel (Free / Hobby)** | Hosts the React + Vite static SPA (`client/`). |
| Backend API | **Render (Free Web Service)** | Hosts the Express + TypeScript API (`server/`, config in `render.yaml`). |
| Database | **MongoDB Atlas (Free M0)** | Persistent storage when `MONGODB_URI` is set (falls back to local JSON when empty). |
| Source Control | **GitHub** | Public repository with commit history. |

*No credit/debit cards or paid plans are required.*

---

## 4. Local Setup & Verification

```bash
# 1. Install dependencies (root helper)
npm run install:all

# 2. Run backend tests
npm test

# 3. Start backend API (http://localhost:4000)
npm run dev:server

# 4. In a second terminal, start frontend (http://localhost:5173)
npm run dev:client
```

Verify health endpoint:
```bash
curl http://localhost:4000/health
curl http://localhost:4000/api/health
```

---

## 5. Free-Tier Deployment Guide

### Option A — Single-URL All-in-One on Vercel (`vercel.json` + `api/index.js`)
Deploys **both** the React frontend and Express backend on one Vercel URL (no separate Render service required):
1. Push this repo to GitHub.
2. On [Vercel](https://vercel.com), click **Add New → Project** and import your repo.
3. Keep **Root Directory** as the repo root (`.`) — Vercel automatically detects `vercel.json`.
4. Leave `VITE_API_BASE_URL` unset (frontend uses same-origin `/api` automatically).
5. Optional: add `MONGODB_URI` (MongoDB Atlas Free M0) for persistent storage across cold starts; without it, `/tmp/cloudwise-db.json` is used (ephemeral).
6. After deploy, verify:
   - Frontend: `https://<your-app>.vercel.app`
   - Health: `https://<your-app>.vercel.app/health` and `https://<your-app>.vercel.app/api/health`

### Option B — Backend on Render (`render.yaml`) + Frontend on Vercel (`client/vercel.json`)
1. Push this repo to a public GitHub repository.
2. On Render, create a new **Web Service** pointing to the repo with **Root Directory:** `server`.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Health check path: `/api/health` (or `/health`).
6. Set environment variables:
   - `NODE_ENV=production`
   - `PORT=10000`
   - `STORAGE_MODE=auto`
   - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`
   - `MONGODB_URI=<your-mongodb-atlas-free-m0-uri>` (optional; without it, local ephemeral JSON is used)

### Frontend on Vercel (`client/vercel.json` included)
1. Import the same GitHub repo on Vercel with **Root Directory:** `client`.
2. Framework preset: **Vite** (`npm run build`, output `dist`).
3. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
4. Deploy and copy your frontend URL and backend `/health` URL into the submission form.

---

## 6. Personal Variant & Evaluator Info

- **Personal Variant:** Open the **Rate Card** page (`/rate-card`) or edit `DEFAULT_ABES_RATE_CARD_VALUES` in [rateCardService.ts](server/src/services/rateCardService.ts) to match the exact values from your roll number's last two digits in the official problem statement PDF.
- **Test Login for Evaluators:** Dedicated marking-only account (never a personal password):
  - **Email:** `evaluator@abes.ac.in`
  - **Password:** `CloudWise@2026`
  - Override via `EVALUATOR_EMAIL`, `EVALUATOR_PASSWORD`, `AUTH_SECRET`, and `ROLL_NO` environment variables on Vercel / Render.
- **AI Tools Declaration Template:** Update this line truthfully before submission, e.g. *"Used AI coding assistant to scaffold the React/Vite frontend, charts, and documentation; reviewed, verified, and customized the rate card and API integration."*

---

## 7. Viva Quick Prep: Scaling to 800 Concurrent Users

If asked how CloudWise would handle **800 simultaneous users**:
1. **Stateless API horizontal scaling:** Move from 1 free instance to multiple replicas behind a load balancer (`auto-scaling` on CPU > 70% — the exact concept simulated by `/autoscaling`).
2. **CDN & Edge caching:** Serve the Vite static bundle via Vercel's global CDN so API servers only handle JSON requests.
3. **Database connection pooling & indexing:** Use MongoDB Atlas with indexes on `createdAt`/`type` (never the single-file local JSON store in production) and avoid write-contention bottlenecks.
4. **Caching read-heavy endpoints:** Cache `GET /api/rate-cards` and `GET /api/advisors/comparison-matrix` in Redis or HTTP `Cache-Control` headers.
5. **Rate limiting & payload validation:** Already protected by Zod schemas and `1mb` JSON limit; add per-IP rate limiting in production.
