# STATUS — Deposit Hawk

Living memory for the build. Update as work lands. `BRIEF.md` = spec, `rubric.json` = the gates, this file = what's done / verified / next / dead ends.

_Last updated: 2026-06-13 — M0 in progress._

## Where we are

**Milestone: M0 — scaffold.** Next.js + TypeScript on Vercel, gate harness, source connectivity confirmed.

## Done & verified

- _(pending first verified slice)_

## In progress

- **M0 — scaffold.** Next.js app router + TS, `.gitignore` (secrets/node_modules excluded), `rubric.json` (6 gates), `STATUS.md`, source connectivity check.

## Next (build sequence)

| # | Milestone | Gate it must pass |
|---|-----------|-------------------|
| M0 | Scaffold + source check | `next build` clean, `npm run check:sources` green |
| M1 | Statute oracle (CA Civ §1950.5) | `gate:statute` |
| M2 | Math engine (21-day deadline + ≤2× bad-faith) | `gate:math` (+ independent reimpl) |
| M3 | Intake + Claude vision extraction | needs-review routing for low confidence |
| M4 | Adjudicate + citation-loaded demand letter | citations all statute-matched |
| M5 | Act: Lob letter behind confirm gate + address verify | `gate:act` |
| M6 | SC-100 fill + form oracle | `gate:form` |
| M7 | Deploy to Vercel + Playwright E2E | `gate:e2e` on live URL |
| M8 | Fresh-context verifier reproduces full `npm run gates` pass | DoD met |

After M8: states 2+ only if time (CA-rock-solid-first was the chosen priority).

## Gate status

All gates `pending` in `rubric.json` until their milestone lands. `npm run gates` reports pending vs pass/fail.

## Environment

- Keys present in `.env.local` (gitignored): `ANTHROPIC_API_KEY`, `LOB_TEST_KEY` (test secret), `VERCEL_TOKEN`. Twilio not yet added (optional).
- Node 20.10. Deploy target: Vercel.

## Dead ends & fixes

- _(none yet)_
