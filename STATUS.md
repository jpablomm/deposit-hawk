# STATUS — Deposit Hawk

Living memory for the build. Update as work lands. `BRIEF.md` = spec, `rubric.json` = the gates, this file = what's done / verified / next / dead ends.

_Last updated: 2026-06-13 — Claude-vision photo intake shipped; all 7 gates green against the live URL; independently verified._

## Where we are

**DONE — California vertical slice + Claude-vision photo intake are live; all 7 gates pass on the deployed URL.**
- **Production URL:** https://deposit-hawk.vercel.app — aliased to the current verified build (`deposit-hawk-p7ws1at9j-…`) via `vercel alias set` (no rebuild). UI is now a screen-by-screen **wizard** (one screen at a time), not a scrolling page.
- `npm run gates -- --url=https://deposit-hawk.vercel.app` → `7 pass · 0 fail · 0 pending`, exit 0 (statute, math, form, act, extract, e2e, grounding).
- Alias confirmed serving the vision build: `/api/extract` → 400 (route exists) and the homepage carries the photo-upload UI; the e2e photo-intake test passes against the alias.
- Fresh-context verifier independently POSTed the fixture to the deployed /api/extract (3 items = $2,000) → `VISION DEPLOY VERDICT: PASS`.

**Next (enhancements, not required for DoD):** states 2+; handwriting demo; richer intake editing.

**Operational notes:**
- Vercel Authentication (Deployment Protection) was disabled on the project (user-authorized) so the URL is public for the gates + demo.
- First deploy of the new project landed as the production target (no prior prod to clobber).
- ⚠️ ANTHROPIC_API_KEY surfaced in Vercel CLI error output during deploy — consider rotating.

## Done & verified

- **Screen-by-screen wizard (true step navigation).** `app/page.tsx` is a single `step` state machine (landing → intake → reading → verdict → letter → sent) with mutually-exclusive `{step==='X' && …}` blocks wrapped in `<div key={step}>` (full remount per transition → prior screens UNMOUNT, never stacked), back-chevron history nav, step pills, and screen-in transitions. Typed path: intake → adjudicate → verdict; photo path: intake → reading (scan→extract→results, needs-review gate) → verdict. `lib/` and `/api/*` untouched; real data bound throughout. e2e navigates the wizard + a **no-stacking regression guard** (prior-screen test-ids must be unmounted on the next screen).
  - _Verified: 7 gates green on the live URL; a multi-lens workflow (independent gates re-run + per-screen screenshots + 3 adversarial reviewers) returned design-fidelity / navigation-correctness / functional-contract all **PASS (high)** — screens confirmed to switch (not stack), real data ($6,000/$2,000), confirm gate server-enforced (400 without `confirmed:true`)._
- **Claude Design port (visual layer only).** Tailwind v3 + design tokens (`tailwind.config.ts`), fonts via next/font (Hanken Grotesk / Newsreader / Spline Sans Mono), Spanish-default ES/EN toggle wired to real copy. Restyled `app/` only — `lib/` and `/api/*` untouched; all handlers, test-ids, the confirmation gate, needs-review, and the not-legal-advice disclosure preserved; real adjudication data bound (verdict hero = live max-recovery/withheld, ✓/✗ cards, verbatim citations, 21-day panel). One e2e assertion localized (`sc100-status`: "populated fields" → "SC-100"). _Verified: tsc/build clean, npm test 47 green, all 7 gates green on the redeployed alias (now `deposit-hawk-if1vgpde1-…`)._
- **Vision photo intake.** `lib/vision/extract.ts` (Anthropic SDK, claude-opus-4-8, forced tool_choice), `/api/extract`, UI photo upload → extracted line items (needs-review badges) flow into adjudication. `gate:extract` (live vision on a Chromium-rendered fixture) + offline `tests/vision/parse.test.ts` + e2e photo-intake test. _Verified: 7 gates green on the live URL; fresh-context verifier hit deployed /api/extract → 3 items = $2,000 → `VISION DEPLOY VERDICT: PASS`._
- **M7 — UI + API routes + deploy + e2e.** Linear flow (intake → adjudicate → confirm gate → certified letter → SC-100) in `app/page.tsx`; route handlers `/api/{adjudicate,letter/send,sc100}` (server-enforced confirm gate). Deployed to Vercel; Playwright e2e + grounding drive the live URL. _Verified: all 6 gates green vs live URL; fresh-context DEPLOY VERDICT: PASS._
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
