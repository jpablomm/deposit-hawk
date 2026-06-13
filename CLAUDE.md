# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Deposit Hawk — a tool that *acts* for a US renter whose landlord illegally withheld their security deposit. Not a chatbot: it verifies the statute, does the penalty math in deterministic code, mails a real certified letter (Lob), and prefills the official small-claims form (CA SC-100). Built for the Claude Fable 5 Build Day hackathon.

**`BRIEF.md` is the authoritative spec — read it in full before doing anything.** It defines the product thesis, the definition of done, the acceptance gates, the autonomy protocol, and the non-negotiable constraints. This file only distills the rules that are easiest to violate by accident.

## Current state

The California vertical slice is **built, deployed, and passing all six gates on the live URL**. Stack: Next.js 15 (App Router, TS) on Vercel; vitest + fast-check for unit/property tests; Playwright for e2e; MuPDF (SC-100 fill, server-only) + pdf-lib; Lob (certified mail).

### Commands
- `npm run dev` — local dev server.
- `npm run build` / `npm start` — production build / serve.
- `npm test` — vitest unit/property suite (offline, fast; this is what the Stop hook runs). Single file: `npx vitest run tests/math/california.test.ts`. Single test: `npx vitest run -t "<name>"`.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run check:sources` — confirm leginfo / Lob / Anthropic respond this session.
- **Gates** (the DoD): `npm run gates -- --url=<deployed-url>` runs all seven from `rubric.json`. Individually: `gate:statute` (live leginfo verbatim), `gate:math` (property + independent reimpl), `gate:form` (SC-100 oracle), `gate:act` (Lob round-trip), `gate:extract` (Claude vision reads the fixture letter), `gate:e2e` (Playwright; targets `DEPLOY_URL` or localhost:3100; includes the photo-intake flow). `grounding` reuses the e2e command.

### Architecture
- `lib/statute/` — fetch + normalize CA Civ. §1950.5 from leginfo; `ca.ts` holds the 9 verbatim citations (the ONLY legal language used anywhere); `snapshot.ts` is the live-verified offline snapshot.
- `lib/math/` — `california.ts` (primary) + `california.independent.ts` (written from statute alone); cross-checked to the cent. Integer cents only; the model never computes money.
- `lib/adjudicate/` — fixed category→ruling table (no model), feeds the math engine, derives bad faith.
- `lib/letter/` — deterministic demand letter; all statute language interpolated verbatim from `ca.ts`.
- `lib/lob/` — address verification + certified-letter creation (server-only).
- `lib/sc100/` — `fields.ts` (pure case→field map), `pdf.ts` (MuPDF fill/read; dynamic import; `serverExternalPackages`), bundled official form at `data/forms/sc100.pdf`.
- `lib/vision/extract.ts` — Claude vision (Anthropic SDK, claude-opus-4-8, forced `tool_choice`) reads a photographed deduction letter into line items; `mapExtraction` is the pure, tested mapping; low-confidence/unknown-category items become needs-review. Fixture: `tests/fixtures/deduction-letter.png`.
- `app/` — a **screen-by-screen wizard** (single `step` state machine in `page.tsx`: landing→intake→reading→verdict→letter→sent; mutually-exclusive blocks under `<div key={step}>` so exactly one screen is mounted — keep it that way, the e2e has a no-stacking guard) + `app/api/{adjudicate,letter/send,sc100,extract}` route handlers (nodejs runtime; send enforces the confirmation gate server-side). **Presentation only** (Tailwind v3, tokens in `tailwind.config.ts`, fonts via next/font: Hanken Grotesk/Newsreader/Spline Sans Mono; Spanish-default ES/EN toggle with an in-file `COPY` dict). Restyle here freely, but keep the e2e test-ids and the `role=heading name="Deposit Hawk"`; legal content (citations, letter, rulings, numbers) is bound from the API, never hardcoded.

### Gotchas
- The official SC-100 is encrypted + XFA-hybrid: **pdf-lib cannot parse it; use MuPDF**. MuPDF is ESM with top-level await → import it dynamically (`await import("mupdf")`), and keep `.mts` for any standalone script that imports it statically.
- Local e2e uses **port 3100** (3000 collides with another dev app on this machine).
- The deployed URL has Vercel Deployment Protection disabled (public) so gates/judges can reach it.

## Operating contract (from BRIEF.md — honor these)

- **Confirmation gate before any real-world action.** No certified letter is mailed without an explicit human confirm. This is the product philosophy, not a nicety.
- **No destructive git or deploy without confirmation.** Never force-push; never deploy to prod without an explicit human confirm.
- **Math is deterministic code, never the model.** Deadline/penalty math lives in tested code, covered by property-based tests, and cross-checked by a *second independent implementation* written from the statute text alone. The model never eyeballs numbers.
- **Every statutory claim is grounded in fetched-this-session text.** No citation may exist that isn't backed by verbatim text string-matched against the official source (CA: leginfo, server-rendered). Do not rely on training memory for the law.
- **Document preparation, not legal advice.** Frame all output as self-help document prep with citations (Upsolve / court self-help model) and a clear "not legal advice" disclosure. Never give individualized legal advice.
- **Correctness over coverage.** A wrong citation or wrong number is worse than none. Low-confidence extracted fields route to a visible "needs review" state — never guess into a legal document.
- **No scraping.** Depend only on clean, credential-light sources you've confirmed respond this session. For state sites that are JS shells, ground against bundled official PDFs and say so honestly. Partial honest coverage beats fabricated coverage.
- **Ship the California vertical slice end-to-end before widening.** If behind, cut in this order: states 2–5 → WhatsApp negotiation → SC-100 (fall back to demand letter alone) → photo intake (fall back to typed input). Mailed letter + verified math is the irreducible core.

## How to work here

- **Verify with fresh eyes, not self-critique.** For anything load-bearing (statute extraction, math, "is it done"), spin up a **fresh-context verifier subagent** — a generator grading its own output is unreliable. The gates in `BRIEF.md` (and `rubric.json` once it exists) are the pass/fail bar; they must pass against the **deployed URL**, not a local belief.
- **Ground every claim.** Before asserting a step succeeded, point to the tool result that proves it. "I think it works" is not-done.
- **Build → run the covering gate → fix on failure → commit → continue.** Don't advance on unverified work. Checkpoint with a real commit before every experiment; a clean revert beats a tangled recovery.
- **Maintain `STATUS.md` at the repo root** as the persistent memory: what's done, what's verified, what's next, and every dead end with its fix so it isn't re-derived. Update it as you go.

## Confirmed external sources (re-confirm they respond at start)

- **Statute oracle:** California legislature (leginfo) — server-rendered, string-matchable.
- **Certified mail:** Lob API — test mode free; one real ~$8 letter for the live demo; includes address verification.
- **Court form:** official CA SC-100 PDF from courts.ca.gov (fillable form fields).
- **Address normalization:** US Census geocoder (no key).
- **Negotiation channel (optional):** Twilio WhatsApp sandbox (pre-join phones before the event).
- **Vision:** use Claude's own vision to read the photographed/handwritten deduction letter.
- **Deploy:** a real live URL (Vercel or Fly). The deployed URL is the deliverable; gates run against it.
