@AGENTS.md

# GeoLead-Scraper

A Next.js SaaS that scrapes Google Maps business data and lets customers export it as CSV/XLSX, with an admin panel for managing customers, per-customer feature access, and pricing.

## Two-tier data model — read this first

- **Free tier** (default, no cost to the platform): scrapes Google Maps' own UI directly via Playwright. This is against Google's Terms of Service and is fragile to markup changes — accepted risk, not a bug.
- **Paid tier** (opt-in per job, customer is charged in-app credits): uses the official Google Places API (New), ToS-compliant and reliable, but costs money per call — this is what paid customers are actually paying for.
- **Owner enrichment** (opt-in, either tier): Google Maps/Places has **no owner name/email field at all**. Enrichment is a best-effort extra step — fetch the business's website, regex pass, then an AI (Gemini via n8n) structuring pass. It must **always** be visibly labeled "Best-Effort / Unverified" in the data model (`confidence`, `source` fields), the UI, and export column headers. Never let this data look equivalent in reliability to core scraped fields.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js App Router + TypeScript, full-stack (UI + Route Handlers) |
| DB | MongoDB + Mongoose |
| Auth | JWT access token (httpOnly cookie, ~15min) + rotating opaque refresh token (httpOnly cookie, ~30 days, hashed in DB) |
| Scraping engine | Playwright (Chromium), in a **separate worker process/container** (`workers/scraper`) — never inside the web app |
| Job queue | MongoDB-backed polling queue (no Redis in v1 — the deploy target has very little free RAM) |
| Paid-tier data source | Google Places API (New), `fieldMask` restricted to exactly the requested fields |
| Owner enrichment | website fetch → regex → n8n webhook → Gemini structuring, scoped to that one sub-step only |
| Exports | `exceljs` streaming writer (XLSX) + `csv-stringify` streaming (CSV), generated on-demand from a Mongo cursor — never buffer the full result set in memory |
| Map picker | Leaflet + MapTiler tiles, drop-pin + radius-circle UX |
| Geocoding | LocationIQ free tier |

## Hard constraints (do not violate)

1. **The web app never launches a browser.** All Playwright/Chromium code lives in `workers/scraper`, a separate Docker image with its own `package.json`. The deploy VPS has very little free RAM — this isolation is load-bearing, not a style preference.
2. **Each worker process runs one job at a time**, enforced in code (`workers/scraper/src/concurrency.ts`), not just via container resource limits. System-wide concurrency is capped at **2 jobs** by running two independent instances of this same single-job worker as separate containers (`worker1`/`worker2` in `docker-compose.prod.yml`) — not by making one process claim multiple jobs. A 3rd simultaneous job queues at 0% until one of the two frees up. Raising past 2 needs a host-RAM headroom re-check first (see the capacity audit in `docs/architecture.md`'s Phase 10) — don't add a `worker3` without re-auditing.
3. **No Redis/BullMQ in v1.** The job queue is a MongoDB polling loop with an atomic `findOneAndUpdate` claim. This is a documented, deliberate simplicity choice for the current infra — don't "improve" it into a Redis dependency without discussion.
4. **Every mutating API route must call `requireUser`/`requireRole`** from `lib/auth/guard.ts`. `proxy.ts` only does a lightweight JWT check for page navigation and is never sufficient authorization on its own.
5. **Credit/balance mutations must be atomic** (`findOneAndUpdate` with a balance-check filter) — never read-then-write, to avoid overdraft races.
6. **n8n is scoped to exactly one thing**: the AI text-extraction call inside owner enrichment. It must never become required for core scraping to succeed — a failed/unreachable n8n call must degrade to empty enrichment fields, logged, never thrown.
7. **Never hardcode per-customer tier/field/limit access or pricing** — always read live from the `User.features` sub-document and `PricingTariff` collection, which the admin panel edits at runtime.

## How the agent team works

This repo has a small agent team under `.claude/agents/`:

- **[orchestrator](.claude/agents/orchestrator.md)** — team head. Entry point for any multi-step feature/bug request; breaks work into subtasks and delegates.
- **[frontend-agent](.claude/agents/frontend-agent.md)** — UI: `app/**/page.tsx`, `app/**/layout.tsx`, the job wizard, the admin UI.
- **[backend-agent](.claude/agents/backend-agent.md)** — API routes, models, auth, credits, Places/n8n clients, the scraper worker.
- **[bug-fixer](.claude/agents/bug-fixer.md)** — triages failed jobs, selector breakage, flaky enrichment.
- **[security-auditor](.claude/agents/security-auditor.md)** — reviews auth, authorization, credit races, n8n exposure, PII labeling. Runs before any deploy is considered complete.

For substantial work, start with the orchestrator; for a small, obviously-scoped change in one area, going straight to the relevant subagent is fine.

## Conventions

- TypeScript strict mode throughout.
- Mongoose schemas live in `models/`, one file per model.
- Every API route handler starts with its auth/role check (see constraint 4 above).
- Commit messages: short, imperative, no fluff (`fix(auth): rotate refresh token on reuse`, not `Fixed a bug`).
- **Never commit `.env`** or any real value for `MONGODB_URI`, JWT secrets, `GOOGLE_PLACES_API_KEY`, `N8N_ENRICHMENT_WEBHOOK_URL`, `LOCATIONIQ_API_KEY`, `MAPTILER_API_KEY` — only `.env.example` with placeholders.

## Full plan

See `docs/architecture.md` for the complete phased build roadmap and `docs/deployment.md` for VPS/Docker/nginx deployment steps.
