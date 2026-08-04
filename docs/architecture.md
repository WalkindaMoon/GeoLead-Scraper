# Architecture & Build Roadmap

Full design rationale lives in the original plan (kept for reference in project memory). This doc tracks the phased roadmap and what's actually built so far.

## Phased Build Roadmap

| Phase | Deliverable | Status |
|---|---|---|
| 0 | Scaffold Next.js+TS app, `.claude/agents/*.md`, `CLAUDE.md`, `README.md`, Mongo connection, base Docker skeleton | Done |
| 1 | Auth (login/refresh/logout), `User` model + admin user CRUD incl. `features` + credit grants, `seed-admin.ts` | Done (untested live — no local Mongo yet) |
| 2 | Worker container + `ScrapeJob`/`ScrapeResult` models + free-tier Maps scrape (no enrichment yet) | Done (untested live — no local Mongo/Docker on this dev machine yet) |
| 3 | Map/category picker UI, field-selection gated by `features`, job creation wizard, live job status page | Done (untested live — no local Mongo/Docker on this dev machine yet) |
| 4 | Owner-enrichment sub-pipeline (website fetch → regex → n8n/Gemini), confidence labeling everywhere | Done (worker side; the n8n workflow itself still needs to be built on the VPS to match the contract below — untested live) |
| 5 | Paid tier: Places API wrappers, credit pre-flight + atomic deduction, `PricingTariff`/`CreditTransaction` + admin pricing UI | Done (Places API calls untested against a real `GOOGLE_PLACES_API_KEY` — verify field names against Google's current docs before production use; run `seed-pricing.ts` before the paid tier is usable) |
| 6 | Streaming CSV/XLSX export | Done (untested live — the streaming plumbing, i.e. `exceljs`'s `WorkbookWriter` + `PassThrough`, and `Readable.toWeb` bridging into a Next.js `Response`, follows documented patterns but hasn't been run against real data yet) |
| 7 | Activity log + customer billing/ledger view | Done (untested live) |
| 8 | Deploy to VPS: `docker-compose.prod.yml` (mem-limited), new nginx site + cert, env secrets, smoke test | **Live** at https://scraper.agentvue.co.uk — see "Phase 8 deploy notes" below for the real bugs this surfaced (all fixed) |
| 9 | `security-auditor` pass (auth, credit races, n8n exposure, PII labeling) + `bug-fixer` pass (selector fragility) | Done — see "Phase 9 review findings" below for what was found and fixed |

*(Documented for later, not built now)*: Stripe self-serve billing; Redis+BullMQ if job volume outgrows single-worker polling.

## Data Model Summary

- **`User`**: `role` (admin/customer), `creditBalance.{free,paid}`, `features` sub-document (`allowFreeTier`, `allowPaidTier`, `allowedFields[]`, `allowOwnerEnrichment`, `maxResultsPerJob`, `maxConcurrentJobs`, `rateLimitJobsPerDay`), hashed refresh tokens.
- **`ScrapeJob`**: search params (area or typed text, category/subcategory, center+radius), `requestedFields[]`, `tier`, `status`, live `progress`, `cost` snapshot.
- **`ScrapeResult`**: one row per business — core fields (name, address, phone, website, rating, reviews, category, lat/lng) plus a separate `enrichment` sub-object (`ownerName/Email/Phone`, `confidence`, `source`, `sourceUrl`).
- **`CreditTransaction`**: signed ledger (grant/deduct/adjustment/refund) — admin-managed billing, no payment gateway in v1.
- **`PricingTariff`**: per scrape-type, per-tier credit cost, admin-editable.
- **`ActivityLog`**: audit trail for the admin activity view.

## Scraping + Enrichment Pipeline

**Free tier**: wizard → job queued → worker claims atomically → Playwright scrapes Maps, writes results incrementally → optional enrichment (website fetch → regex → n8n/Gemini) → never fails the job.

**Paid tier**: pre-flight credit check → worker calls Places API Text Search + Place Details with a restricted `fieldMask` → results written the same way → credits deducted atomically.

n8n's role is scoped to exactly one thing: the AI text-extraction call inside enrichment. It's never on the critical path for core scraping.

### n8n enrichment webhook contract

`workers/scraper/src/enrichment/callN8n.ts` POSTs to `N8N_ENRICHMENT_WEBHOOK_URL` and expects this shape — the actual n8n workflow (Gemini node etc.) still needs to be built on the VPS to match it:

Request body:
```json
{
  "businessName": "Example Cafe",
  "websiteUrl": "https://example-cafe.co.uk",
  "pageText": "<stripped homepage + contact/about page text, truncated to 12,000 chars>"
}
```
Header: `X-Shared-Secret: <N8N_ENRICHMENT_SHARED_SECRET>` if that env var is set on the worker (see risk #4 below — the n8n workflow should reject requests missing/mismatching this header once it's wired up).

Expected 200 response body (any other status, a timeout, or a malformed body all degrade to "nothing found," never an error):
```json
{
  "ownerName": "Jane Smith",
  "ownerEmail": "jane@example-cafe.co.uk",
  "ownerPhone": "+44 20 7946 0000",
  "confidence": "medium"
}
```
All fields optional; `confidence` must be `"low"`, `"medium"`, or `"high"` (defaults to `"medium"` if omitted/invalid). The worker only treats the AI result as usable if at least one of `ownerName`/`ownerEmail`/`ownerPhone` is present.

## Risks

1. Google's ToS — free-tier Maps scraping is against it; Places API tier exists as the compliant fallback.
2. GDPR/PECR on owner enrichment — always keep it labeled unverified/best-effort; platform ToS pushes end-use compliance to the customer.
3. VPS RAM is tight — re-verify before Phase 8, consider swap.
4. ~~n8n webhook has no auth on `/webhook/*`~~ — **fixed during Phase 8 deploy**: the live "GeoLead Enrichment" n8n workflow validates `X-Shared-Secret` in its first Code node and throws (no Gemini call, no data returned) on any mismatch — verified live: a wrong-secret request produces an `error` execution and never reaches Gemini.
5. Google Maps' DOM selectors (`workers/scraper/src/maps/*.ts`) are inherently fragile and will need upkeep as Google changes markup — this is normal maintenance, not a one-time bug. First real instance of this hit on the very first live deploy test (see Phase 8 deploy notes below) and is already fixed.
6. `/api/geocode` falls back to Nominatim's public API when `LOCATIONIQ_API_KEY` is unset (same pattern as the MapTiler/OSM tile fallback) — fine for the site owner testing the wizard, but Nominatim's usage policy caps this well below any real customer volume. Set `LOCATIONIQ_API_KEY` before onboarding real customers who'll type locations instead of clicking the map.

## Phase 9 review findings

Two independent review passes (security-auditor and bug-fixer personas) ran against the full codebase before any VPS deploy. All six real findings were fixed:

**Bugs:**
1. `runJob` in `jobRunner.ts` had its initial `startedAt` save *outside* the try/catch — if that save (or any other) threw, the job stayed stuck in `"processing"` forever with no watchdog to recover it. Fixed: the whole body is now inside the try, and the failure-path save itself has a raw-`updateOne` fallback so a job can basically never get permanently stuck.
2. Free-tier credit deduction didn't exist at all — the pre-flight check and the documented "admin can set a nonzero free-tier rate to cap usage" story were real, but nothing ever decremented `creditBalance.free` after a free job completed, so any such cap was silently unenforced. Fixed: `deductCredits` in `workers/scraper/src/credits.ts` is now tier-agnostic and called after both free and paid jobs via a shared `chargeForResults` helper.

**Security:**
3. **HIGH** — CSV/XLSX formula injection: scraped/enrichment field values (the latter sourced from arbitrary third-party business websites) flowed unsanitized into exported cells, so a value like `=HYPERLINK(...)` would execute as a live formula when a customer opened the file in Excel/Sheets. Fixed: `lib/export/columns.ts` now prefixes any value starting with `=+-@` (or a tab/CR) with a leading `'`, the standard mitigation.
4. **MEDIUM** — the real n8n webhook URL (`n8n.agentvue.co.uk/...`) was committed in both `.env.example` files instead of a placeholder, publishing the location of a live, currently-unauthenticated, cost-incurring endpoint. Fixed: replaced with a generic placeholder in both files. The underlying gap (no shared-secret enforcement on the n8n side) was fixed separately during Phase 8 — see risk #4 above.
5. **LOW** — refresh-token hash comparison used `===` instead of a constant-time comparison. Fixed: added `timingSafeEqualHex` in `lib/auth/jwt.ts`, used in both `/api/auth/refresh` and `/api/auth/logout`.
6. **LOW** — `job.error.stack` (server file paths/internals) was returned to any caller, including a job's own non-admin owner. Fixed: `lib/jobs.ts`'s `sanitizeJobForResponse` strips `error.stack` for non-admin callers in both `/api/jobs` and `/api/jobs/[id]`.

## Phase 8 deploy notes

The VPS deploy itself was the first time any of this code actually ran — no local Docker/MongoDB existed on the dev machine through Phases 1-9. It surfaced ten real, previously-undetected bugs and gaps (build/runtime bugs, then UX gaps found via real user testing on the live site), all fixed same-session:

1. Root `tsconfig.json`'s `include: ["**/*.ts", ...]` pulled `workers/scraper/**` into the web app's TypeScript project, which depends on packages (`playwright`) not installed in the web image's `node_modules`. Passed every local build only because `workers/scraper/node_modules` happened to already exist on the dev machine. Fixed: excluded `workers` in `tsconfig.json` and `eslint.config.mjs`.
2. `workers/scraper/Dockerfile`'s runner stage never copied `package.json`, so Node had nothing to read `"type"` from. Fixed: added the copy.
3. The worker used `"type": "module"` + `module: "ESNext"`, so `tsc` left relative imports extension-less (`from "./db"`), which native Node's ESM loader rejects (`ERR_MODULE_NOT_FOUND`) — correct for `tsx` (dev mode) but not for `node dist/index.js` (Docker). Fixed: switched the worker to CommonJS (no actual need for ESM here).
4. `playwright` was a caret range (`^1.48.0`) in `package.json` while the Dockerfile's base image was hardcoded to `v1.48.0-jammy` — npm resolved 1.62.1, and Playwright requires the npm package and browser binaries to match exactly (`browserType.launch: Executable doesn't exist`). Fixed: pinned the exact version in both places.
5. Mongoose (v9) deprecated `findOneAndUpdate`'s `{ new: true }` option in favor of `{ returnDocument: 'after' }` — the worker's 5-second poll loop was spamming the deprecation warning into logs forever. Fixed in all three call sites.
6. **The actual scraper, once running**, hit Google's EU/UK cookie-consent interstitial (`consent.google.com`) on every request from this VPS's UK IP — `searchMaps` was silently landing on "Before you continue to Google Maps" instead of any real results (job completed successfully with 0 results, no error). Diagnosed with a one-off Playwright script run directly in the container (screenshot + button-text dump), fixed with `workers/scraper/src/maps/googleConsent.ts`: detects the interstitial and clicks "Accept all" once per page/context, called from both `searchMaps.ts` and defensively from `scrapeListing.ts`. Verified live: after the fix, the same search URL correctly returns real listing links.
7. **Found via real user testing after deploy**: the only seeded account is `role: "admin"`, and `proxy.ts` strictly redirected admins away from `/dashboard` to `/admin` — so the admin/owner account could never actually reach the customer job wizard at all (silently redirected, no error shown). Fixed: admins can now access `/dashboard` too (only genuinely other roles get redirected away — there are only two roles today, so this is effectively "logged in and not explicitly blocked"). Also added a "Customer view →" link in the admin nav so this is discoverable. Separately, the wizard had no way to type a location by name (map-click only, since typed-location search was deliberately deferred in Phase 3) — added `/api/geocode` (LocationIQ if configured, else a Nominatim fallback — see risk #6) plus a location search box in the wizard that moves the map pin; the job-creation contract itself didn't need to change since this just resolves a name to `center` coordinates client-side before submitting the same `mode:"area"` payload as before.
8. **Sessions silently died after 15 minutes** — nothing ever called `/api/auth/refresh`. A plain `<a href>` download link (the export buttons) can't be intercepted and retried the way a `fetch()` call could, so it just failed outright once the access token expired; this actually affected every page, not just exports. Fixed with `app/SessionKeepAlive.tsx`, a client component mounted in both authenticated layouts that calls refresh every 10 minutes (safely under the 15-min TTL).
9. **No logout button existed anywhere in the UI** — `/api/auth/logout` was built in Phase 1 but never wired to any button. Fixed with `app/LogoutButton.tsx` in both sidebars. Also added: self-service password change (`/api/me/password`, surfaced on a new `/dashboard/settings` and `/admin/settings` page via the shared `SettingsPanel` component) and admin-initiated password reset for any user (`/api/admin/users/[id]/reset-password`, a modal on `/admin/users`) — neither existed before; both revoke all of that user's refresh tokens so a changed/reset password actually signs out other sessions.
10. **Full visual redesign** — the app had zero design system (raw black-on-white inline styles throughout). Added a proper CSS design system in `app/globals.css` (brand palette, `.btn`/`.card`/`.table-wrap`/`.badge`/`.field` component classes, a dark teal/indigo gradient sidebar shell), an SVG logo (`public/logo.svg` full wordmark, `public/logo-mark.svg` icon-only for the sidebar, `app/icon.svg` as the browser favicon), and a redesigned login page (gradient background, centered card). All admin/dashboard pages restyled to use the new classes instead of ad hoc inline styles; job/tier status now render as colored badges instead of plain text.

Also built and verified live during this phase: the "GeoLead Enrichment" n8n workflow (webhook → shared-secret check → Gemini via the existing `googlePalmApi` credential → JSON parse → respond), created via n8n's internal REST API (no browser automation available in this session) and confirmed end-to-end with both a valid test payload (correct structured extraction) and an invalid-secret payload (correctly rejected, never reached Gemini).

## Phase 10: concurrent-job capacity investigation (2026-08-03)

**Report**: two customers (Bangladesh target, Egypt target) submitted jobs close together; the second sat at 0% for 10+ minutes.

**Root causes found, live, via `docker exec`/`docker stats`/log inspection (not assumption):**

1. **By design, not a bug**: `workers/scraper/src/index.ts`'s poll loop claims and runs exactly one `ScrapeJob` at a time (see hard constraint #2 in `CLAUDE.md`). A second job genuinely queues behind the first — confirmed live, a job created 10 minutes after the first was still `status: "pending"`, 0% progress, exactly matching the report. This was a deliberate Phase-0 tradeoff given the VPS's RAM budget, documented up front — not a defect, but the actual customer-visible impact of it was worse than intended because of finding #2.
2. **Actual bug**: the currently-processing job (Egypt, 50 max results) took 23+ minutes instead of the ~6 minutes a job that size normally takes, and the worker's logs showed **107 occurrences of Chromium `page.goto: Page crashed`** during that single run, each one silently absorbed by the existing per-listing `try/catch` in `jobRunner.ts` (so the job kept going but lost data rather than failing outright — worse than a loud failure, since it looked like "still running" rather than "broken"). Root cause: Docker's default `/dev/shm` is only 64MB (`docker exec geolead_worker df -h /dev/shm` confirmed `64M` total), and headless Chromium relies heavily on `/dev/shm` for shared memory when rendering JS-heavy SPAs like Google Maps — a well-known, classic Docker+Chromium failure mode. `docker stats` also showed the worker pinned at 700MiB/700MiB (its old `mem_limit`) and 107% CPU while this was happening, i.e. genuinely resource-saturated at its old cap, compounding the crashes.

**Fix (this phase)**:
- `docker-compose.prod.yml` / `docker-compose.yml`: added `shm_size: "512m"` to the `worker` service (Playwright's own Docker guidance) and raised `worker`'s `mem_limit` from `700m` to `1024m` on the prod compose file so the larger shm allocation — which counts against the container's memory cgroup — doesn't just re-starve Chromium's regular heap instead. Confirmed safe against host headroom (see capacity numbers below).
- `workers/scraper/src/jobRunner.ts`: `chromium.launch` now passes `--disable-dev-shm-usage` as defense-in-depth (falls back to disk-backed `/tmp` if shm is ever undersized again), and the shared `page` now aborts `image`/`font`/`media` resource-type requests before any navigation — cuts per-page memory footprint and load time, since the scraper only ever reads text/attributes, never renders visually.

**Capacity audit (numbers gathered live during this investigation):**
- Host: 7.7GB total RAM, 6 CPU cores, 162GB free disk (disk is not a constraint).
- At the time of checking, non-GeoLead containers (Phonate sim-app, n8n, WordPress, the AI-sales stack, Whisper STT) collectively held roughly 3.4GB+ of the box's RAM; ~2.2GB was available/free.
- GeoLead's three containers: `geolead_mongo` (`mem_limit: 400m`), `geolead_web` (`512m`), `geolead_worker` (raised `700m` → `1024m` this phase, `cpus: "1"`).
- The `1024m`/`512m` shm worker change fits comfortably inside the ~2.2GB available headroom with margin left for the other services.

**On true multi-job concurrency** (running 2+ scrapes at once instead of queuing): not implemented this phase — it's a cost/infrastructure decision, not just a code change. It would need (a) the poll loop in `index.ts` changed to claim N jobs and run N browser instances, and (b) roughly `N ×` a Chromium instance's RAM footprint (realistically 400-600MB each with the new resource-blocking, likely more before it) reserved on top of the fixed baseline above — on the *current* ~2.2GB headroom that's room for maybe one extra concurrent job (N=2) without touching other services or the VPS's plan, not more. Flagged for the user to decide rather than built unilaterally.

## Phase 10.1: max-2 concurrent jobs (2026-08-04)

User confirmed they wanted N=2 (e.g. 6 customers, 2 jobs can run simultaneously, a 3rd queues at 0% until one finishes).

**Approach chosen**: horizontal scaling, not a poll-loop rewrite. `index.ts`'s `pollOnce()` already claims a job via an atomic `findOneAndUpdate({status:"pending"}, {status:"processing", ...})` — this is already race-safe across multiple processes reading the same collection, so running a *second, fully independent* instance of the same single-job worker gives exactly 2-way concurrency for free, with no changes to the claim logic, `jobRunner.ts`, or `concurrency.ts`'s per-process lock. The alternative (rewrite the loop to claim/run N jobs per process) was rejected: it's more code, harder to reason about failure isolation (one process now owns N browser instances instead of N processes each owning one), and the container-per-worker approach gives free memory isolation — one worker's Chromium instance running out of control can't starve the other's.

**Changes**:
- `docker-compose.prod.yml`: split the single `worker` service into `worker1`/`worker2`, both identical (same image, `mem_limit: 1024m`, `shm_size: "512m"`, `cpus: "1"`, `container_name: geolead_worker1`/`geolead_worker2`).
- `workers/scraper/src/index.ts`: `WORKER_ID` now derives from `process.env.HOSTNAME` (Docker's per-container short ID) instead of `process.pid`, which is `1` in every container and would otherwise make two workers' job records/logs indistinguishable.
- `workers/scraper/src/concurrency.ts`: comment updated to state plainly that this file only ever enforced one-job-per-*process*; system-wide concurrency is a deployment topology decision (how many worker containers are running), not something this file controls.
- `CLAUDE.md` hard constraint #2 updated to describe the 2-worker model and to flag that raising past 2 needs a fresh RAM headroom check before adding a `worker3`.

**Capacity impact**: two `1024m`-capped Chromium workers can together use up to ~2GB (observed single-worker usage under the new resource-blocking was ~780MB actual against a 1GB cap), against the ~2.2GB headroom measured in Phase 10 — this leaves a materially thinner safety margin for the other shared services (n8n, Whisper, Phonate sim-app, WordPress) than before. Not a blocker (still fits), but worth monitoring (`docker stats`, `free -h`) after real concurrent-customer usage, and is the reason `CLAUDE.md` now explicitly gates any `worker3` behind a re-audit rather than treating N as freely scalable.

## Known limitation: duplicated ScrapeJob/ScrapeResult schemas

`workers/scraper/src/models/{ScrapeJob,ScrapeResult}.ts` are hand-duplicated copies of `models/{ScrapeJob,ScrapeResult}.ts`, not imports — the worker is a separate Docker deployable whose build context (`workers/scraper/`) doesn't include the repo-root `models/` directory, and it has its own `mongoose` install. Both copies pin the same explicit `collection` name so they can never silently target different MongoDB collections, but **field changes to either schema must be applied to both files by hand**. If this becomes a real maintenance burden, the fix is a shared internal package (npm workspace) both services import — not attempted in v1 to keep the two deployables genuinely decoupled.
