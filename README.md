# GeoLead-Scraper

A Google Maps business-data scraper SaaS, built with Next.js. Customers pick a search area (map or typed location) and a business category, choose which data fields they want, run a scrape job, and download the results as CSV or XLSX. A public marketing site (`/`, `/pricing`, `/features`, `/faq`) and self-serve signup (`/register`, 50 free leads) sit alongside the existing admin panel for managing customers, per-customer feature access, and pricing.

Two data tiers:

- **Standard** — scrapes Google Maps directly (business name, address, phone, website, rating, etc.), plus a best-effort "owner contact" enrichment step (name, email, phone, address, social links) using AI. Priced per lead ($0.012/credit by default, admin-editable) — new signups get 50 free credits, then top up via card/PayPal (USD) or card/bKash/Nagad/Rocket (BDT, Bangladesh).
- **Paid (Places API)** — opt-in per job, admin-enabled per customer, uses the official Google Places API for reliable structured data from a separate credit pool.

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

See `.env.example` for the full list. At minimum you'll need `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_PLACES_API_KEY` (paid tier), `N8N_ENRICHMENT_WEBHOOK_URL` (owner enrichment), `LOCATIONIQ_API_KEY` (geocoding), and `MAPTILER_API_KEY` (map tiles). Credit top-ups need `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`/`PAYPAL_CLIENT_SECRET`/`PAYPAL_WEBHOOK_ID`, and `SSLCOMMERZ_STORE_ID`/`SSLCOMMERZ_STORE_PASSWORD` — each payment method is independently optional and just returns a "not configured" error if its keys are unset.

## Project status

Early scaffold — see `docs/architecture.md` for what's built vs. planned.
