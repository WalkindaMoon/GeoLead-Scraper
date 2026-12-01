# Deployment (VPS)

Target: the shared production VPS (host and SSH access are provided separately by the project owner — never commit them), running alongside other Docker services and reverse-proxied by native nginx.

## Ports

- Web app: `127.0.0.1:3003` (3000-3002, 5432, 5678, 6379, 8080, 9000, 27017, 3306 are already taken by other services on this host — do not reuse).
- Mongo: new container `geolead_mongo`, its own volume, **not** any existing database container on the host.

## Before deploying

- Re-check free RAM on the host (`free -h`) — it was ~830MB free / 2.9GB available at plan time, which is thin for a new Mongo container plus a Chromium-running worker. Consider adding/expanding swap if it's still this tight.
- Confirm the worker container has `mem_limit: 700m` (or similar) set in `docker-compose.prod.yml`, and that `workers/scraper/src/concurrency.ts` enforces single-job concurrency in code, not just via the container limit.
- Add a shared-secret header check to the n8n enrichment workflow before this goes live — `/webhook/*` paths currently have no auth, which was fine for prior internal-only use but not for a public-facing SaaS worker calling it.

## Steps

1. Add a new nginx site file under `/etc/nginx/sites-enabled/` for the chosen subdomain (default: `scraper.agentvue.co.uk`), proxying to `127.0.0.1:3003`, following the same pattern as the existing `agentvue.co.uk` / `n8n.agentvue.co.uk` site files.
2. Issue a Let's Encrypt cert via certbot for the new subdomain.
3. Copy `.env.example` to `.env` on the VPS (web app) and `workers/scraper/.env.example` to `workers/scraper/.env` (worker), fill in real secrets — never commit these.
4. `docker compose -f docker-compose.prod.yml build && docker compose -f docker-compose.prod.yml up -d`.
5. Smoke test: hit `https://<subdomain>` over HTTPS, confirm the nginx→Next.js proxy works, confirm `docker stats` shows the worker container respecting its memory cap, and confirm only one browser process runs at a time under concurrent job submission.
