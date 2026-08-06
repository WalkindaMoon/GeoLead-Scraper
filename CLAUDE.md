@AGENTS.md

# GeoLead-Scraper

A Next.js SaaS that scrapes Google Maps business data and lets customers export it as CSV/XLSX. Self-serve signup (with a one-time 50-credit bonus) exists alongside admin-provisioned accounts; an admin panel manages customers, per-customer feature access, and pricing.

## Two-tier data model — read this first

- **Standard/"free" tier** (default): scrapes Google Maps' own UI directly via Playwright. This is against Google's Terms of Service and is fragile to markup changes — accepted risk, not a bug. Despite the internal `tier: "free"` name (kept to avoid a risky rename across ~15 files — see Phase 10.2 in `docs/architecture.md`), this tier is **not free to the customer** — it's priced per lead via `PricingTariff` + `BillingSettings.usdPerCredit`/`bdtPerCredit` (1 credit = 1 lead, $0.012 by default). Only the one-time 50-credit self-serve signup bonus is actually free.
- **Paid tier** (opt-in per job, admin-enabled per customer, customer is charged in-app credits from a separate `creditBalance.paid` pool): uses the official Google Places API (New), ToS-compliant and reliable, but costs money per call. Not exposed in the self-serve signup flow — still an admin-provisioned option.
- **Owner enrichment** (opt-in, either tier): Google Maps/Places has **no owner name/email field at all**. Enrichment is a best-effort extra step — fetch the business's website (raw HTML first, for social links; then tag-stripped text), regex pass, then an AI (Gemini via n8n) structuring pass for owner name/email/phone/address. It must **always** be visibly labeled "Best-Effort / Unverified" in the data model (`confidence`, `source` fields), the UI, and export column headers. Never let this data look equivalent in reliability to core scraped fields.
- **Credit top-ups**: self-serve, via `/dashboard/billing`. Stripe (cards) and PayPal for USD/global; SSLCommerz (bundling bKash/Nagad/Rocket/local cards) for BDT/Bangladesh. All three are wired-up-but-inert until real merchant credentials are supplied — see Phase 10.2 in `docs/architecture.md`.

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
| Card payments | `stripe` npm package (Checkout Sessions + webhook signature verification) — the one deliberate exception to this codebase's otherwise dependency-light style; webhook HMAC verification isn't worth reimplementing by hand |
| PayPal | Direct REST calls (Orders API v2 + webhook signature-verify API), no SDK |
| Bangladesh payments | SSLCommerz (aggregator bundling bKash/Nagad/Rocket/local cards/mobile banking) via a thin custom REST client — not three separate direct integrations, see Phase 10.2 in `docs/architecture.md` |
| Currency/country detection | `ip-api.com` free tier, best-effort, always overridable — never a hard gate |
| Signup/login fraud protection | Cloudflare Turnstile (CAPTCHA, fails open if unconfigured) + a purpose-built `SecurityEvent`/`BlockedEntity` pair for rate-limiting and IP/device/email/country blocking |

## Hard constraints (do not violate)

1. **The web app never launches a browser.** All Playwright/Chromium code lives in `workers/scraper`, a separate Docker image with its own `package.json`. The deploy VPS has very little free RAM — this isolation is load-bearing, not a style preference.
2. **Each worker process runs one job at a time**, enforced in code (`workers/scraper/src/concurrency.ts`), not just via container resource limits. System-wide concurrency is capped at **3 jobs** by running three independent instances of this same single-job worker as separate containers (`worker1`/`worker2`/`worker3` in `docker-compose.prod.yml`) — not by making one process claim multiple jobs. A 4th simultaneous job queues at 0% until one of the three frees up. Raising further needs a fresh host-RAM headroom re-check first (see the capacity audits in `docs/architecture.md`'s Phase 10 and Phase 14) — don't add a `worker4` on the assumption headroom is still the same as last measured.
3. **No Redis/BullMQ in v1.** The job queue is a MongoDB polling loop with an atomic `findOneAndUpdate` claim. This is a documented, deliberate simplicity choice for the current infra — don't "improve" it into a Redis dependency without discussion.
4. **Every mutating API route must call `requireUser`/`requireRole`** from `lib/auth/guard.ts`. `proxy.ts` only does a lightweight JWT check for page navigation and is never sufficient authorization on its own.
5. **Credit/balance mutations must be atomic** (`findOneAndUpdate` with a balance-check filter) — never read-then-write, to avoid overdraft races.
6. **n8n is scoped to exactly one thing**: the AI text-extraction call inside owner enrichment. It must never become required for core scraping to succeed — a failed/unreachable n8n call must degrade to empty enrichment fields, logged, never thrown.
7. **Never hardcode per-customer tier/field/limit access or pricing** — always read live from the `User.features` sub-document and `PricingTariff` collection, which the admin panel edits at runtime.
8. **Payment webhooks must independently verify the payment with the provider before crediting anything** (Stripe signature check, PayPal's webhook-signature-verify API, SSLCommerz's val_id re-validation) — never trust a webhook body or a browser redirect alone. Crediting is done via `lib/billing/creditOrder.ts`'s `markOrderPaidAndCredit`, whose `pending`→`paid` flip is a single atomic `findOneAndUpdate` — this is what makes it safe for a webhook to fire twice (or for both the webhook and a return-URL handler, in PayPal's case) without double-crediting. Any new payment path must reuse this helper, not roll its own crediting logic.
9. **No job may run unbounded.** Individual Playwright calls all carry their own timeouts, but a wedged Chromium process can make those never fire — observed live for 22+ hours on one job (see Phase 12 in `docs/architecture.md`), permanently occupying that worker's single concurrency slot. `jobRunner.ts`'s `withJobTimeout`/`JOB_TIMEOUT_MS` is the outer safety net; don't add a new job-execution path that bypasses it.
10. **`/api/auth/register` and `/api/auth/login` must check `lib/security/blocklist.ts`'s `isBlocked()` before doing anything else**, and any new auto-blocking logic must go through `createBlock()` rather than writing to `BlockedEntity` directly. Auto-blocks must always carry a `durationMs` (temporary) — a permanent auto-block from one flood of attempts is itself a DoS vector against a legitimate shared IP. See Phase 13 in `docs/architecture.md`.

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
- **Never commit `.env`** or any real value for `MONGODB_URI`, JWT secrets, `GOOGLE_PLACES_API_KEY`, `N8N_ENRICHMENT_WEBHOOK_URL`, `LOCATIONIQ_API_KEY`, `MAPTILER_API_KEY`, `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`/`PAYPAL_CLIENT_SECRET`/`PAYPAL_WEBHOOK_ID`, `SSLCOMMERZ_STORE_ID`/`SSLCOMMERZ_STORE_PASSWORD` — only `.env.example` with placeholders.

## Full plan

See `docs/architecture.md` for the complete phased build roadmap and `docs/deployment.md` for VPS/Docker/nginx deployment steps.
