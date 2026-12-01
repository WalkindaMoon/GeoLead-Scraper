# GeoLead

**B2B lead-generation SaaS that turns a map area and a business category into a clean, exportable lead list.**

Customers draw a search area on a map (or type a location), pick a business category and the data fields they need, and run a scrape job. Results arrive live in the dashboard and download as CSV or XLSX. An admin panel controls customers, per-customer feature access, pricing, credits and security.

[![CI](https://github.com/WalkindaMoon/GeoLead-Scraper/actions/workflows/ci.yml/badge.svg)](https://github.com/WalkindaMoon/GeoLead-Scraper/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-Chromium-2EAD33?logo=playwright&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

---

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Engineering rules](#engineering-rules)
- [Deployment](#deployment)
- [Known risks and limitations](#known-risks-and-limitations)
- [Contributing](#contributing)
- [Security](#security)
- [Licence](#licence)

## Features

**For customers**
- Map-based search: drop a pin and set a radius, or type a location (Country → State → Area cascade, search-as-you-type).
- Choose a business category and exactly which fields to collect.
- Live job progress, completion notifications and a job history.
- Streaming CSV / XLSX export, safe for large result sets.
- Optional **owner-contact enrichment** (owner name, email, phone, address, social links) from the business's own website — always labelled *Best-Effort / Unverified*.
- Self-serve signup with a one-time free credit bonus, then credit top-ups by card or PayPal (USD) or SSLCommerz (BDT).

**For admins**
- Overview dashboard with real usage metrics.
- Customer management: credits, per-customer feature flags, field access, daily job limits, password resets.
- Cross-customer lead browser with filters, keyword search, permanent serial numbers and bulk export.
- Admin-editable pricing tariffs, credit prices and business categories.
- Security console: rate limiting, CAPTCHA (Cloudflare Turnstile) and IP / device / email / country blocking.
- Activity log for auditing.

**Two data tiers**

| Tier | Source | Notes |
|---|---|---|
| Standard (`tier: "free"` internally) | Google Maps UI via Playwright | Default. Priced per lead; the internal name is historical. |
| Premium (`tier: "paid"`) | Official Google Places API (New) | Opt-in per job, admin-enabled per customer, separate credit pool. |

## Architecture

```mermaid
flowchart LR
    U[Customer / Admin browser] -->|HTTPS| N[nginx]
    N --> W[Next.js web app<br/>UI + Route Handlers]
    W <--> M[(MongoDB)]
    W -->|webhooks + checkout| P[Stripe / PayPal / SSLCommerz]
    subgraph Workers [Scraper workers x3 - one job each]
        S1[worker1]
        S2[worker2]
        S3[worker3]
    end
    Workers <-->|poll + atomic claim| M
    Workers -->|Standard tier| G[Google Maps via Chromium]
    Workers -->|Premium tier| GP[Google Places API]
    Workers -->|optional enrichment| E[Business website → regex → n8n / Gemini]
```

- **The web app never launches a browser.** All Playwright code lives in `workers/scraper`, a separate image with its own `package.json`.
- **Job queue = MongoDB.** Workers poll and claim jobs atomically with `findOneAndUpdate`. No Redis in v1, by design.
- **Concurrency** is three single-job worker containers, so three jobs run at once system-wide and further jobs queue.
- **Enrichment never fails a job.** If n8n is unreachable, the enrichment fields are left empty and the failure is logged.

Full design rationale, phase history and incident notes: [`docs/architecture.md`](docs/architecture.md).

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript (strict), full-stack |
| Database | MongoDB + Mongoose |
| Auth | JWT access token (httpOnly cookie, ~15 min) + rotating hashed refresh token (~30 days) |
| Scraping | Playwright / Chromium in a separate worker container |
| Premium data | Google Places API (New) with a restricted `fieldMask` |
| Enrichment | Website fetch → regex → n8n webhook → Gemini |
| Exports | `exceljs` streaming writer + `csv-stringify`, straight from a Mongo cursor |
| Maps & geocoding | Leaflet + MapTiler tiles, LocationIQ geocoding |
| Payments | Stripe, PayPal REST (Orders v2), SSLCommerz |
| Bot protection | Cloudflare Turnstile + custom rate-limit / blocklist |
| Runtime | Docker Compose behind nginx |

## Repository layout

```
.
├── app/                    # Next.js App Router
│   ├── (marketing)/        # Public site: home, pricing, features, FAQ, legal
│   ├── (auth)/             # Login, register (+ Turnstile)
│   ├── dashboard/          # Customer area: new job, jobs, billing, settings
│   ├── admin/              # Admin area: users, leads, pricing, security, activity, settings
│   └── api/                # Route Handlers (auth, jobs, billing, admin, geocode, ...)
├── lib/                    # Server/shared logic: auth, billing, credits, export, geo, security, seo
├── models/                 # Mongoose models, one per file
├── scripts/                # Seed and backfill scripts (run with tsx)
├── workers/scraper/        # Standalone scraper worker (Playwright, Places API, enrichment)
├── docs/                   # Architecture, deployment, product blueprint
├── proxy.ts                # Lightweight page-navigation auth check (not authorisation)
├── Dockerfile              # Web app image
├── docker-compose.yml      # Local development stack
└── docker-compose.prod.yml # Production stack (memory-capped, localhost-bound ports)
```

## Getting started

### Prerequisites

- Node.js **20+** and npm
- MongoDB 6+ (local install, or `docker compose up mongo`)
- Playwright Chromium for the worker (`npx playwright install chromium`)

### 1. Web app

```bash
npm install
cp .env.example .env.local      # fill in values (see below)
npm run dev                     # http://localhost:3000
```

### 2. Scraper worker

```bash
cd workers/scraper
npm install
npx playwright install chromium
cp .env.example .env
npm run dev
```

### 3. Seed data

```bash
npx tsx scripts/seed-admin.ts        # first admin user (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
npx tsx scripts/seed-pricing.ts      # default pricing tariffs
npx tsx scripts/seed-categories.ts   # starting business categories
```

### Alternative: everything in Docker

```bash
docker compose up --build            # mongo + web + one worker
```

## Environment variables

Copy [`.env.example`](.env.example) (web) and [`workers/scraper/.env.example`](workers/scraper/.env.example) (worker). Never commit real values.

| Variable | Used by | Required | Purpose |
|---|---|---|---|
| `MONGODB_URI` | web, worker | Yes | MongoDB connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | web | Yes | Token signing secrets (long random strings) |
| `NEXT_PUBLIC_APP_URL` | web | Yes | Public base URL (SEO, redirects, payment return URLs) |
| `GOOGLE_PLACES_API_KEY` | web, worker | Premium tier | Google Places API (New) |
| `N8N_ENRICHMENT_WEBHOOK_URL`, `N8N_ENRICHMENT_SHARED_SECRET` | worker | Enrichment | n8n webhook and its shared secret |
| `LOCATIONIQ_API_KEY` | web | Production | Geocoding (falls back to public Nominatim in dev) |
| `NEXT_PUBLIC_MAPTILER_API_KEY` | web | Production | Map tiles (falls back to OSM tiles in dev) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | web | Optional | Card payments |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MODE` | web | Optional | PayPal payments |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_MODE` | web | Optional | BDT payments |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | web | Recommended | CAPTCHA (fails open if unset) |
| `POLL_INTERVAL_MS`, `JOB_TIMEOUT_MS` | worker | Optional | Queue poll interval; hard per-job timeout (default 40 min) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | `seed-admin.ts` | Seeding only | First admin account |

Payment providers are independent: any provider left unconfigured returns a clear "not configured" error.

## Scripts

| Command | Where | What it does |
|---|---|---|
| `npm run dev` | root | Next.js dev server |
| `npm run build` / `npm start` | root | Production build / serve |
| `npm run lint` | root | ESLint |
| `npm run typecheck` | root | TypeScript check, no emit |
| `npm run dev` | `workers/scraper` | Worker with hot reload |
| `npm run build` / `npm start` | `workers/scraper` | Compile / run the worker |
| `npx tsx scripts/<name>.ts` | root | Seed and backfill scripts |

CI runs lint, typecheck and build for both the web app and the worker on every push and pull request.

## Engineering rules

These are load-bearing. The full list, with reasons, is in [`CLAUDE.md`](CLAUDE.md).

1. Never launch a browser from the web app. Playwright stays in `workers/scraper`.
2. One job per worker process, enforced in code. Don't add workers without re-checking host RAM.
3. No Redis/BullMQ without discussion. The queue is a MongoDB polling loop.
4. Every mutating API route calls `requireUser` / `requireRole` from `lib/auth/guard.ts`. `proxy.ts` is not authorisation.
5. Credit and balance changes are atomic (`findOneAndUpdate` with a balance filter), never read-then-write.
6. n8n is only used for enrichment and must never be on the critical path.
7. Never hardcode per-customer access or pricing. Read from `User.features` and `PricingTariff`.
8. Payment webhooks re-verify with the provider and credit only through `markOrderPaidAndCredit`.
9. No unbounded jobs. All job execution goes through `withJobTimeout`.
10. Register and login check `isBlocked()` first. Auto-blocks are always temporary.

## Deployment

Production runs on a shared VPS with Docker Compose (`docker-compose.prod.yml`) behind nginx with Let's Encrypt TLS. All container ports bind to `127.0.0.1`. Steps and pre-checks are in [`docs/deployment.md`](docs/deployment.md). Server access and production secrets come from the project owner and are never stored in this repo.

> The host is shared with other production services and has limited RAM. Don't run `next build` on the server while workers are busy, and get the owner's sign-off before changing worker count, memory limits or nginx.

## Known risks and limitations

- **Google Terms of Service.** The Standard tier scrapes the Google Maps UI. This is against Google's ToS and can break when Google changes its markup. Premium tier (Places API) is the compliant route.
- **Personal data.** Enrichment can collect personal data (for example sole-trader owner details). Treat exports as personal data under UK GDPR/PECR. Keep the *Best-Effort / Unverified* labels.
- **Duplicated schemas.** `ScrapeJob` / `ScrapeResult` are defined in both `models/` and `workers/scraper/src/models/`. Keep them in sync (see `docs/architecture.md`).
- **No automated tests yet.** CI covers lint, typecheck and build only. Adding tests for auth, credits and payment webhooks is the top engineering priority.
- **`exceljs` advisory.** A moderate advisory exists on its bundled `uuid`. The only offered fix is a major downgrade, so it's tracked rather than applied.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for branching, commit conventions and the pull-request checklist.

## Security

See [`SECURITY.md`](SECURITY.md). Report vulnerabilities privately to the project owner, not in public issues.

## Licence

Proprietary. All rights reserved. No licence is granted to copy, modify or distribute this code without written permission from the owner.
