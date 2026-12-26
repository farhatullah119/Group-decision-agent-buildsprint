# Group Decision Agent

**Decide Together. Save Together.** · *مل کر فیصلہ کریں، مل کر بچت کریں۔*

Built for **BuildSprint 2026 — Category 1: Smarter Customer Experiences**.

Group Decision Agent is a full-stack, bilingual (**English + Urdu RTL**) tool-using AI agent powered by **Google Gemini (`gemini-helium`) via Google Cloud Vertex AI with Application Default Credentials (no Gemini API key required)** and deterministic TypeScript financial calculations. It helps friend groups with conflicting budgets, locations, and dietary constraints discover, validate, compare, and adaptively replan dining and activity offers in Peshawar.

> **Mock Data Disclaimer:** All 14 merchants, 32 offers, and friend profiles are fictional mock data created solely for demonstration and testing. These are **not** real BOGO Liv promotions, and no real bookings or payments occur.

---

## Key Capabilities

- **Server-Only Vertex AI Orchestration (ADC)**: Express backend initializes `@google/genai` with `vertexai: true`, reading `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION` from environment variables and authenticating via Application Default Credentials (ADC). No Gemini API keys are used or exposed.
- **Automatic Local Deterministic Fallback**: If Vertex AI or the backend is unavailable (such as offline or preview environments without GCP credentials), the app seamlessly falls back to the identical local deterministic tool pipeline and shows a quiet *"Local deterministic engine used"* note so the demo never breaks.
- **Complete Tool-Calling Trace in Agent Log**: Always logs every tool step with input and output summaries:
  - `get_group_profile` — Loads members, total budget, lowest individual cap, mandatory dietary rules, and preferences.
  - `search_eligible_offers` — Scans 32 mock offers across 14 Peshawar dining and activity merchants.
  - `validate_offer` — Enforces expiry date, valid weekday, minimum spend, exclusions, redemption cap, min group size, and mandatory vegetarian option.
  - `calculate_group_savings` — Performs 100% deterministic TypeScript arithmetic (`BOGO`, `% off`, `fixed off`, `group deal`, `free item`) respecting `maxDiscount` caps and checking **every** member's individual budget.
  - `compare_group_options` — Ranks strictly eligible and universally affordable options (never labels a plan affordable if even one member is over budget).
  - `replan_group_decision` — Invalidates the expired winner, adds Usman (`PKR 1,000`, Fast food, Hayatabad), preserves the original 5 member profiles (including Sara's mandatory vegetarian rule), recalculates everything, and produces a **BEFORE vs AFTER** comparison.
- **Bilingual English & Urdu (RTL)**: Complete interface translations, RTL layout switching, formatted bold explanations (no raw `**` markdown symbols), and Gemini responses in the selected language.
- **Human-in-the-Loop Claim Approval**: Simulated-only confirmation modal before finalizing any reward claim.

---

## Judge Scenario Test Results (Verified)

### Automated Test Suite (`npm test`)
All **7/7** unit tests pass (`tsx --test tests/agent.test.ts`):
- Mock catalog counts (14 merchants, 32 offers including `BOGO` and `Activity`) — **PASS**
- `get_group_profile` aggregation (5 members, total Rs 8,500, min Rs 1,500, Sara veg required) — **PASS**
- `validate_offer` edge cases (`expired`, `wrong_weekday`, `min_spend_not_met`, `excluded_product`, `no_vegetarian`, `redemption_limit_reached`) — **PASS**
- `calculate_group_savings` exact arithmetic & `maxDiscount` capping — **PASS**
- Strict individual budget gate (never recommends if even 1 member is over budget) — **PASS**
- `replan_group_decision` expiry + Usman Rs 1,000 + Sara veg rule preserved + BEFORE vs AFTER diff — **PASS**
- Server request validation (`validateAgentRequest`) — **PASS**

### Scenario 1: Initial Judge Run (5 Members · Saturday, Dec 26, 2026)
- **Group**: Ali (Rs 2,000), Ahmed (Rs 1,500), Sara (Rs 1,500, Vegetarian only), Hamza (Rs 2,000), Bilal (Rs 1,500)
- **Catalog Audit**: **12 eligible**, **20 rejected** (4 expired, 4 wrong weekday, 3 min spend not met, 3 excluded product, 3 no vegetarian option, 2 redemption limit reached, 1 over budget)
- **Top 2 Compared**:
  1. **University Town Grill** — Original Rs 8,000 · Discount Rs 2,000 (25%) · Final Rs 6,000 · **Rs 1,200/person** (all 5 within budget, veg confirmed)
  2. **Crescent Oven** — Original Rs 8,250 · Discount Rs 1,650 (20%) · Final Rs 6,600 · **Rs 1,320/person** (all 5 within budget, veg confirmed)

### Scenario 2: Replan (`Main offer expired + Usman joined with Rs 1,000`)
- **Group**: 6 members (original 5 unchanged + Usman Rs 1,000, Fast food, Hayatabad). Lowest individual budget tightened from **Rs 1,500 → Rs 1,000**.
- **Catalog Audit**: **8 eligible**, **24 rejected** (**4 newly rejected**: University Town Grill [`expired`, `over_budget`], Crescent Oven [`over_budget`], Cantt Charcoal & Greens [`over_budget`], Town Slice Co. [`over_budget`])
- **New Top 2 Compared**:
  1. **Hayatabad Bite Lab** — Original Rs 6,960 · Discount Rs 1,740 (25%) · Final Rs 5,220 · **Rs 870/person** (all 6 within Rs 1,000, veg confirmed)
  2. **Board Bazaar Dastarkhwan** — Original Rs 6,900 · Discount Rs 1,320 (19.1%) · Final Rs 5,580 · **Rs 930/person** (all 6 within Rs 1,000, veg confirmed)
- **Logged Tool Sequence**: `replan_group_decision` → `get_group_profile` → `search_eligible_offers` → `validate_offer` → `calculate_group_savings` → `compare_group_options` → `explain_decision`

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend**: Express 4, Node.js 22, `@google/genai` (Vertex AI + Application Default Credentials)
- **Testing**: Built-in `node:test` + `tsx`
- **Deployment**: Multi-stage `Dockerfile` for Google Cloud Run

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Authenticate locally with Application Default Credentials (optional for live Vertex AI)**
   ```bash
   gcloud auth application-default login
   ```
   Copy `.env.example` to `.env` and set:
   ```bash
   GOOGLE_CLOUD_PROJECT="your-gcp-project-id"
   GOOGLE_CLOUD_LOCATION="us-central1"
   PORT=3000
   ```
   *(If left unconfigured locally, the app automatically uses the local deterministic fallback engine.)*

3. **Run development server (Express + Vite on `$PORT` / 3000)**
   ```bash
   npm run dev
   ```

4. **Run automated tests and type check**
   ```bash
   npm test
   npm run lint
   ```

5. **Build and run production container locally**
   ```bash
   docker build -t group-decision-agent .
   docker run -p 8080:8080 -e PORT=8080 group-decision-agent
   ```

---

## One-Command Google Cloud Run Deployment

Ensure the **Vertex AI API** is enabled in your project and the Cloud Run service account has `roles/aiplatform.user`:

```bash
gcloud run deploy group-decision-agent \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,GOOGLE_CLOUD_PROJECT=$(gcloud config get-value project),GOOGLE_CLOUD_LOCATION=us-central1"
```

The container listens on `$PORT` (default `8080`), authenticates to Vertex AI via Application Default Credentials with **no API key**, and serves both the `/api/*` endpoints and built frontend assets.

---

## API Endpoints

| Method | Endpoint | Purpose |
| :-- | :-- | :-- |
| `GET` | `/api/health` | Cloud Run readiness/liveness probe (`provider: "vertex-ai-adc"`, `vertexConfigured` boolean) |
| `GET` | `/api/catalog` | Returns mock Peshawar merchants, offers, and default member profiles |
| `POST` | `/api/agent/run` | Runs Vertex AI Gemini tool-calling evaluation for a group and optional custom goal |
| `POST` | `/api/agent/replan` | Runs adaptive Vertex AI replanning (expired winner + Usman joining with PKR 1,000) |


## Live Demo

https://group-decision-agent-228298442652.us-central1.run.app
