# GeoLead-Scraper

A Google Maps business-data scraper SaaS, built with Next.js. Customers pick a search area (map or typed location) and a business category, choose which data fields they want, run a scrape job, and download the results as CSV or XLSX. Admins manage customers, per-customer feature access, and pricing.

Two data tiers:

- **Free** — scrapes Google Maps directly (business name, address, phone, website, rating, etc.), plus a best-effort "owner contact" enrichment step using AI. No cost to the platform or the customer.
- **Paid** — opt-in per job, uses the official Google Places API for reliable structured data. Customer pays in-app credits; admin sets pricing.

See `CLAUDE.md` for the full architecture, hard constraints, and how this repo's `.claude/agents/` dev team works. See `docs/architecture.md` for the phased build roadmap and `docs/deployment.md` for VPS deployment steps.

## Local development

Requires Node.js 20+, a running MongoDB instance, and (for the worker) Playwright's Chromium.

```bash
npm install
cp .env.example .env.local   # fill in real values
npm run dev                  # web app on http://localhost:3000
```

To run the scraper worker locally:

```bash
cd workers/scraper
npm install
cp .env.example .env
npm run dev
```

To seed an initial admin user:

```bash
npx tsx scripts/seed-admin.ts
```

To seed default pricing tariffs (free tier = 0 credits, paid tier = 2 credits/result):

```bash
npx tsx scripts/seed-pricing.ts
```

To seed the starting business categories (also manageable afterward at Admin -> Settings -> Business Categories):

```bash
npx tsx scripts/seed-categories.ts
```

## Environment variables

See `.env.example` for the full list. At minimum you'll need `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_PLACES_API_KEY` (paid tier), `N8N_ENRICHMENT_WEBHOOK_URL` (owner enrichment), `LOCATIONIQ_API_KEY` (geocoding), and `MAPTILER_API_KEY` (map tiles).

## Project status

Early scaffold — see `docs/architecture.md` for what's built vs. planned.
