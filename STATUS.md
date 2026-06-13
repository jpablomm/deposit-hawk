# STATUS — Deposit Hawk

Living memory for the build. Update as work lands. `BRIEF.md` = spec, `rubric.json` = the gates, this file = what's done / verified / next / dead ends.

_Last updated: 2026-06-13 — M1-M6 core complete & verified; M7 (UI + deploy + e2e) next._

## Where we are

**4 of 6 gates implemented & green** (statute, math, form, act). Backend vertical is complete: statute → math → adjudication → letter → Lob → SC-100. **Next: M7 — UI (intake → adjudicate → confirm → letter → SC-100) wired to API routes, deploy to Vercel, Playwright e2e + grounding gate against the live URL.** Then Claude-vision photo intake as the last enhancement.

## Done & verified

- **M6 — SC-100 form oracle.** `lib/sc100/{fields,pdf,source}.ts`. Official encrypted/XFA SC-100 (bundled from courts.ca.gov) is unparseable by pdf-lib; **MuPDF** fills + reads it (dynamic import; declared `serverExternalPackages`). `gate:form` fills 16 fields then re-parses → every field equals the case data. _Verified: gate:form exit 0, 16/16 fields match + valid PDF._
- **M5 — act round-trip (Lob).** verify + certified letter + rendered PDF. _Verified: gate:act exit 0 — deliverable, ltr_ id, USPS tracking, real PDF._
- **M3/M4 core — adjudication + grounded demand letter** (commit 55261fc).
- **M2 — math engine.** `lib/math/{types,california,california.independent}.ts` + `lib/util/date.ts` (UTC calendar-day math). Integer cents only. Primary + an independent impl (written by a fresh context from statute text alone, imports only types). 21-day deadline ((h)(1)), ≤2× deposit statutory damages ((m)), actual damages = max(0, deposit − returned − lawful).
  - _Verified:_ `gate:math` exit 0 — agreement test (5000 random cases, field-by-field equality to the cent) + 10 property/worked-example tests. Fresh-context verifier confirmed independence + gate pass → `MATH VERDICT: PASS`. `npm test` 25 tests green.
- **M1 — statute oracle.** `lib/statute/{fetch,ca,snapshot}.ts`; 9 verbatim §1950.5 citations with subdivisions ((b)(1-3) deductions, (h)(1) deadline/itemize/return, (h)(7) bad-faith forfeiture, (m) ≤2× penalty + court discretion). `gate:statute` fetches live and verifies all 9 verbatim; offline snapshot test runs in `npm test`.
  - _Verified by fresh-context verifier:_ independently fetched §1950.5 (200, 193,100 bytes), all 9 quotes verbatim + all subdivisions correct → `STATUTE VERDICT: PASS`. `gate:statute` exit 0; `npm test` 14 tests green.
- **M0 — scaffold (commit `c54f55e`).** Next.js 15 App Router + TS; `.gitignore` excludes `.env.local`, `node_modules`, `.next`, `.claude/settings.local.json`; `rubric.json` encodes the 6 gates; `scripts/gates/run-all.ts` reports pending/pass/fail; `vitest` + `tests/scaffold.test.ts` guard the DoD spec.
  - _Verified by fresh-context verifier:_ `npm test` exit 0 (3 tests), `npm run build` exit 0 (clean), `npm run check:sources` exit 0 (leginfo/Lob/Anthropic all 200), secrets untracked + ignored.

## In progress

- _(none — awaiting go for M1)_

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
