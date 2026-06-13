# Deposit Hawk 🦅

**Get your security deposit back. A tool that *acts*, not a chatbot that answers.**

🔗 **Live demo:** https://deposit-hawk.vercel.app · 📄 [Brief](BRIEF.md) · ✅ [Rubric](rubric.json) · 🤖 Built autonomously with **Claude Opus 4.8**

> ⚖️ Self-help document preparation with statute citations — **not legal advice**, and not a law firm.

---

## The problem

Landlords sit on billions in wrongfully withheld security deposits. Nearly every US renter faces this, and almost none fight it — because they'd never call a lawyer, and a chatbot can only tell them their rights, not *do* anything about it. Every existing product sells to landlords.

Deposit Hawk is for the renter. You photograph the landlord's deduction letter, and it:

1. **Reads it** — Opus 4.8 vision extracts each claimed deduction into structured line items (low-confidence items are flagged for human review, never silently guessed).
2. **Proves the law** — checks every deduction against **California Civil Code §1950.5**, with each citation matched **verbatim against the live statute** (no paraphrasing the law).
3. **Does the math** — computes the exact amount owed in **deterministic code**, cross-checked by a second independent implementation. In the demo: a **$2,400** deposit withheld in full; the tool *allows* the lawful cleaning fee and *flags* an ambiguous water-bill line for review, finding **$1,950 wrongfully withheld** (repainting, carpet, nail holes — all ordinary wear). Because the landlord blew the 21-day deadline (43 days elapsed), a statutory penalty of **up to 2× the deposit ($4,800)** applies — **up to $6,750 recoverable**.
4. **Acts** — generates and mails a real USPS **certified** demand letter (with tracking), and prefills the official **SC-100** small-claims form, ready to file. Behind an explicit human confirmation gate.

Spanish-first. Mobile-first. Free.

## Why it's trustworthy (and not just a wrapper)

The model never invents the things that have to be right. **Legal reasoning is gated by verifiable oracles:**

- Every statute citation must be a **verbatim substring of text fetched live** from the California legislature that session — enforced by a CLI gate.
- The deadline + penalty math runs in **deterministic code**, covered by property-based tests over thousands of randomized cases, and must **agree to the cent** with a second implementation written independently from the statute text.
- Low-confidence extractions route to a visible **"needs review"** state instead of guessing into a legal document.

The model's judgment is an input to a workflow engine — not the source of truth.

## How it was built — autonomously, with Opus 4.8

The interesting part: we didn't hand-write this. We **briefed Opus 4.8, gave it a machine-checkable definition of done, and let it build and grade its own work** — intervening only with new information (API keys, a deploy approval), never course-corrections.

- **[`BRIEF.md`](BRIEF.md)** — the spec: problem, audience, definition of done, constraints.
- **[`rubric.json`](rubric.json)** — "done" as 7 CLI-checkable gates (below).
- **[`.claude/agents/verifier.md`](.claude/agents/verifier.md)** — a fresh-context verifier that grades the work *before* it's allowed to stop (independent context beats self-critique).
- **[`.claude/settings.json`](.claude/settings.json)** — a **Stop hook** that runs the test suite after *every* turn and feeds failures back, so the model catches its own breakages via tests, not a human.
- **[`CLAUDE.md`](CLAUDE.md)** + **[`STATUS.md`](STATUS.md)** — durable memory and the operating contract.
- A **`/goal`** self-correction loop held the target and drove the build turn-by-turn until the gates passed on the live URL; a grounding rule ("audit every claim against a tool result") kept status reports honest; every green gate was committed for clean revert points.

### The gates (`npm run gates -- --url=<deployed>`)

| Gate | What it proves |
|------|----------------|
| **statute** | Every citation is verbatim in text fetched live from leginfo this run |
| **math** | Property tests pass **and** an independent reimplementation agrees to the cent |
| **form** | The populated SC-100 re-parses; every field equals the case data |
| **act** | A real Lob certified-letter round-trip: object created, render PDF valid, address verified |
| **extract** | Opus 4.8 vision reads the deduction letter into sane structured line items; low-confidence → needs-review |
| **e2e** | Playwright drives intake → adjudicate → confirm → letter → SC-100 against the **deployed URL** |
| **grounding** | Every status the app reports carries a tool-result id (no fabricated claims) |

A fresh-context verifier independently reproduces that pass before "done" is accepted.

## Tech

Next.js 15 (App Router, TypeScript) on Vercel · `vitest` + `fast-check` (property tests) · Playwright (e2e) · MuPDF + pdf-lib (SC-100 fill/re-parse) · [Lob](https://lob.com) (certified mail + address verification) · Opus 4.8 vision (`claude-opus-4-8`) for extraction · California legislature (leginfo) as the statute oracle.

## Run it

```bash
npm install
cp .env.local.example .env.local   # add ANTHROPIC_API_KEY, LOB_TEST_KEY
npm run dev                         # http://localhost:3100

npm test                            # fast unit + property tests (statute, math, form)
npm run gates -- --url=<deployed>   # all 7 gates against a live URL
```

---

Built for the Claude **Opus 4.8** Build Day. Document-preparation aid with citations — not legal advice.
