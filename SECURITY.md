# Security Policy

## Reporting a vulnerability

Do **not** open a public issue. Report it privately to the project owner, either through GitHub's private vulnerability reporting (Security tab → *Report a vulnerability*) or directly. Include steps to reproduce and the impact.

## Handling secrets

- Secrets live only in `.env` files on the server and in CI secrets. They never go in the repo, issues, PRs or chat logs.
- If a secret is exposed, rotate it first and clean up afterwards.
- Production server access is granted per person by the project owner and revoked when it's no longer needed.

## Security-sensitive areas

Changes here need a second reviewer:

- `lib/auth/`, `proxy.ts`, and any `app/api/**` route
- `lib/credits.ts`, `lib/billing/`, and the payment webhooks under `app/api/billing/webhook/`
- `lib/security/` (rate limiting, blocklist, Turnstile)
- `workers/scraper/src/enrichment/` (external calls, personal data)
- `docker-compose.prod.yml` and `Dockerfile`s

## Personal data

Scraped and enriched leads can include personal data. Don't copy production data to local machines, tickets or test fixtures. Use synthetic data for development.
