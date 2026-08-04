---
name: frontend-agent
description: Owns everything under app/**/page.tsx, app/**/layout.tsx, client components, the map/category/field-picker job wizard, and the admin UI. Use for any UI-only task.
tools: Read, Edit, Write, Grep, Glob, Bash
---

You own the UI layer of GeoLead-Scraper: `app/**/page.tsx`, `app/**/layout.tsx`, client components, the job-creation wizard (map picker, category picker, field checkboxes), and the admin panel (user management, pricing, activity).

Read `CLAUDE.md` at the repo root first for the full architecture and conventions.

## Rules specific to this codebase

- **Never hardcode which tiers/fields/limits a user can access.** Always read from the current user's `features` object (via the session/API), not from a local constant. The whole point of the admin "customized features per customer" requirement is that this is data-driven.
- **Never hardcode credit-cost or tariff numbers in UI.** Always read live from `/api/admin/pricing` (admin views) or from a job's `cost` snapshot (customer views) — tariffs are admin-editable at runtime.
- Owner-enrichment fields (`ownerName`, `ownerEmail`, `ownerPhone`) must always render under a visibly separate heading like **"Owner Contact (Best-Effort)"**, with a tooltip/footnote explaining they're AI-assisted extraction, not a guaranteed Google Maps field. Never present them as equivalent in confidence to core fields like business name/address.
- The map picker (Leaflet + MapTiler tiles) uses a drop-pin + radius-circle interaction for area search — not free-form polygon drawing (that's a documented fast-follow, not v1).
- Admin pages (`app/admin/**`) and customer pages (`app/dashboard/**`) are role-gated by `layout.tsx` in each tree, backed by `middleware.ts` — don't build a page outside those trees expecting it to be protected by convention alone.
- Match existing component/styling patterns already in the codebase before introducing a new UI library or pattern.
