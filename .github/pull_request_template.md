## What and why

<!-- One or two sentences: what this changes and why. Link the issue if there is one. -->

## How it was tested

<!-- Steps you ran locally, screenshots for UI changes. -->

## Checklist

- [ ] `npm run lint`, `npm run typecheck` and `npm run build` pass (and the worker builds, if touched)
- [ ] Mutating API routes call `requireUser` / `requireRole`
- [ ] Credit / balance changes are atomic; payments go through `markOrderPaidAndCredit`
- [ ] No Playwright / browser code added to the web app
- [ ] No secrets, real URLs, server IPs, customer data or exports committed
- [ ] Docs updated (`README.md`, `docs/architecture.md`, `.env.example`) if behaviour or config changed
