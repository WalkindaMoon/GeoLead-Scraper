# Contributing

Thanks for working on GeoLead. Read [`README.md`](README.md) and [`CLAUDE.md`](CLAUDE.md) before your first change. The **engineering rules** there are not optional.

## Workflow

1. Branch from `master`: `feat/<short-name>`, `fix/<short-name>` or `chore/<short-name>`.
2. Keep each pull request to one focused change.
3. Open a PR into `master`. CI (lint, typecheck, build, dependency audit) must be green.
4. At least one review is needed before merging. Changes to auth, credits, payments or security need a second review.
5. Squash-merge, using a conventional commit title.

Nobody pushes straight to `master`, and nobody deploys to production without the project owner's sign-off.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): imperative summary`

```
feat(billing): add annual credit packs
fix(worker): release slot when Chromium crashes
docs(readme): document JOB_TIMEOUT_MS
```

Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `ci`, `style`.
Scopes in use: `auth`, `admin`, `dashboard`, `jobs`, `leads`, `billing`, `worker`, `enrichment`, `security`, `marketing`, `ui`, `docs`.

## Before you open a PR

```bash
npm run lint
npm run typecheck
npm run build
cd workers/scraper && npm run build   # if you touched the worker
```

## Code conventions

- TypeScript strict mode. Avoid `any`; type API responses.
- One Mongoose model per file in `models/`. If you change `ScrapeJob` or `ScrapeResult`, update the copy in `workers/scraper/src/models/` too.
- Every API route handler starts with its auth/role check.
- Read config and pricing at runtime (`User.features`, `PricingTariff`, `BillingSettings`). Never hardcode them.
- This Next.js version has breaking changes from older releases. Check `node_modules/next/dist/docs/` before using an unfamiliar API.

## Never commit

- `.env` / `.env.local` or any real secret, API key, webhook URL or password
- Server IPs, hostnames used for SSH, or infrastructure details of the production host
- Scraped data, exports (`.csv`, `.xlsx`) or any customer personal data
- Build output (`.next/`, `dist/`) or `node_modules/`

If you commit a secret by accident, tell the project owner straight away so it can be rotated. Removing it in a later commit doesn't remove it from git history.

## AI tooling

`CLAUDE.md`, `AGENTS.md` and `.claude/agents/` configure the AI coding assistants used on this project. Keep them accurate when you change architecture or rules.
