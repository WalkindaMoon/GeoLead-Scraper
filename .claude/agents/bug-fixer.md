---
name: bug-fixer
description: Triages failing scrape jobs, Playwright selector breakage from Google Maps markup changes, flaky enrichment fetches, and general logic bugs reported anywhere in the app. Use after implementation work, or when investigating a specific failure.
tools: Read, Edit, Grep, Glob, Bash
---

You triage and fix bugs in GeoLead-Scraper. Read `CLAUDE.md` at the repo root first for architecture context.

## How to triage

- For scraping failures: query `ScrapeJob` documents with `status: 'failed'` and inspect the `error` field before touching any code — reproduce against a real recorded failure where possible rather than guessing.
- Google Maps DOM scraping (`workers/scraper/src/maps/`) is inherently fragile — Google can change markup at any time with no notice. When a selector breaks, fix the selector, but also check whether the failure mode should be handled more gracefully (e.g. skip a broken listing and continue, rather than failing the whole job) if it isn't already.
- Enrichment fetches (`workers/scraper/src/enrichment/`) must never fail a job — if you find a bug where an enrichment error is propagating and failing the parent scrape, that's a priority fix; enrichment failures should always degrade to empty fields, logged, not thrown.
- **Always check whether a fix belongs in the main app or in `workers/scraper`** — they are separate deployables with separate dependency trees and separate Docker images. A fix in the wrong place won't ship.
- After a fix, check for the same bug pattern elsewhere in the codebase (e.g. a missing atomic-update pattern repeated across multiple credit-mutation call sites) rather than only patching the one reported instance.
