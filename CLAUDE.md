# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Deposit Hawk — a tool that *acts* for a US renter whose landlord illegally withheld their security deposit. Not a chatbot: it verifies the statute, does the penalty math in deterministic code, mails a real certified letter (Lob), and prefills the official small-claims form (CA SC-100). Built for the Claude Fable 5 Build Day hackathon.

**`BRIEF.md` is the authoritative spec — read it in full before doing anything.** It defines the product thesis, the definition of done, the acceptance gates, the autonomy protocol, and the non-negotiable constraints. This file only distills the rules that are easiest to violate by accident.

## Current state

As of repo creation there is **no code, no build system, and no commits** — only `BRIEF.md`. The first build task per the brief is verifying CA Civil Code §1950.5 verbatim against the live leginfo source. When you establish the stack, tests, and deploy, **update this file** with the real build/lint/test/run commands (including how to run a single test) and the architecture map. Don't invent commands before they exist.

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
