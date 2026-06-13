# BRIEF.md — Deposit Hawk

## Intent (read this first)

I'm building a tool for the Claude Fable 5 Build Day hackathon. I am the founder of a real-estate software company, so I know this domain, but **this is a fresh standalone public repo — no prior code**. You'll have ~6 hours. I'm going to brief you now, answer your clarifying questions, then let you run with minimal steering. Your job is to plan, build, verify your own work, and get this to a live URL with a session log that shows you catching and fixing your own failures.

**The audience for what you build:** a US renter — often someone who'd never call a lawyer, frequently Spanish-speaking — whose landlord has illegally withheld their security deposit. **The audience for the demo:** hackathon judges in San Francisco watching ~50 demos in a row, plus async reviewers reading the repo, this brief, the rubric, and the session log.

**Before you start building, ask me anything ambiguous.** Then propose a short plan and a definition of done, and check it with me once. After that, run.

## The problem and the thesis

Landlords sit on billions in wrongfully withheld security deposits. Every existing product (Rhino, Jetty, Obligo) sells to *landlords*. The renter is unarmed and the need is rare, so they reach for a chatbot — which will explain their rights and draft a letter, and stop there.

**That gap is the entire product. We are a tool that *acts*, not a tool that *answers*.** A chatbot cannot verify the statute, cannot do the penalty math reliably, and — decisively — cannot put a certified letter in the mail or hand someone a court-ready filing. Deposit Hawk does all three. Every build and demo decision should favor the **act + verify** layer over the advice layer.

## What we're building

A single linear web flow (not a chat UI, not a dashboard):

1. **Intake.** The tenant provides their situation — photograph/upload the landlord's deduction letter (use your vision to extract the line items), or report that the deadline passed with no response. Plus deposit amount, move-out date, tenancy length, state.
2. **Adjudicate.** Classify every claimed deduction against the governing statute (start with California). Compute the exact entitlement — deposit wrongfully withheld plus any bad-faith penalty — with **deterministic code, not the model**. Every legal claim cites verbatim statute text fetched live from the primary source.
3. **Act.** Generate a citation-loaded demand letter and, **behind a human confirmation gate**, send it as a *real certified letter* via the Lob API (real USPS tracking number). Prefill the official small-claims form (California SC-100) as a ready-to-file artifact. Optionally run a negotiation thread over a real channel (Twilio WhatsApp sandbox), Spanish-first.

## Definition of done (the goal you hill-climb on)

This is the target. It must be true on the **deployed URL**, verifiable without a human:

> A user can complete the full flow — intake → adjudication with verified citations → confirm → a real certified letter created via Lob with a tracking number → a populated SC-100 PDF — for the California case, on the live URL, and an automated end-to-end check passes against that URL.

You are done when an independent verifier (fresh context) can run the gates below and they all pass against the deployed URL. Not when you *believe* it works — when a check *proves* it.

## The bar (gates — formalized in rubric.json; build to them)

1. **Statute oracle.** Every statutory claim in any generated letter must string-match verbatim text fetched live from the California legislature source (leginfo). No citation may exist that isn't backed by a fetched-this-session quote.
2. **Math gate.** The deadline/penalty calculator is implemented in code and covered by property-based tests over many randomized (deposit, dates) cases. A *second, independent* implementation written from the statute text alone must agree to the cent. The model never eyeballs the math.
3. **Form oracle.** The generated SC-100 re-parses and every populated field equals the case data.
4. **Act round-trip.** A Lob letter object is created, its render URL returns a valid PDF, and the recipient address passes Lob's own verification.
5. **End-to-end.** An automated browser check drives the whole flow on the deployed URL and passes.
6. **Grounding.** No status you report is accepted unless it's backed by a tool result from this session.

## How to work (the autonomy protocol)

- **Verify with fresh eyes, not self-critique.** For anything load-bearing — the statute extraction, the math, the final "is it done" — spin up a **fresh-context verifier subagent** to check it. A generator grading its own output is unreliable; an independent context is not.
- **Ground every claim.** Before you assert a step succeeded, point to the tool result that proves it. Treat "I think it works" as not-done.
- **The build/verify loop.** Build a slice → run the gate that covers it → if it fails, read the failure and fix it → commit → continue. Don't advance on unverified work.
- **Keep a memory file.** Maintain a `STATUS.md` at the repo root: what's done, what's verified, what's next, and every dead end you hit with the fix, so you don't re-derive it. Update it as you go.
- **Checkpoint constantly.** Commit before every experiment with a real message; a clean revert beats a tangled recovery.
- **Tell me what matters, verbatim.** When you hit a real decision point or finish a milestone, surface it to me directly — don't bury it. Otherwise, keep running.
- **Expect long turns.** Take the time to do it right; I'm checking in asynchronously, not watching every token.

## The long-horizon work (this is where the autonomy story lives)

The shipped product is California-deep and human-gated. The **autonomy showcase is the build, not the product UX:** after California works end-to-end, **autonomously build and verify a 50-state security-deposit statute table** — for each state, the return deadline, the penalty rule, the itemization/receipt rules, and what counts as normal wear and tear — with each entry grounded against that state's official source, and a verifier subagent quarantining any state whose parameters don't re-derive from the cited text. This is a repeatable per-state unit of work that produces exactly the session log this event rewards: long unattended stretches, per-state gates rejecting bad data, and visible learning across states. Note: California's statute is live-string-matchable; some states' legislature sites are JavaScript shells, so for those, ground against bundled official PDFs and say so honestly — partial, honest coverage beats fabricated coverage.

## Hard constraints (non-negotiable)

- **Public repo, no scraping.** Everything we depend on is a clean, credential-light source the agent or user owns. Do not scrape anti-bot-walled sites; do not depend on any source you haven't confirmed responds.
- **Document preparation, not legal advice.** Frame all output as self-help document preparation with citations (the court-self-help-center / Upsolve model). Include a clear "this is not legal advice / not a lawyer" disclosure. Never give individualized legal advice.
- **Confirmation gate before any real-world action.** No certified letter is ever mailed without an explicit human confirm. The gate is the product philosophy, not a nicety.
- **Correctness over coverage.** A demand letter makes affirmative legal claims; a wrong citation or wrong number is worse than none. If confidence is low on an extracted field, route it to a visible "needs review" state — never guess into a legal document.
- **Don't over-build.** Ship the California vertical slice end-to-end before widening. If you're behind, cut in this order: states 2–5 → WhatsApp negotiation → SC-100 (fall back to the demand letter alone) → photo intake (fall back to typed input). The mailed letter + verified math is the irreducible core.

## Tech and data (confirmed live as of prep; re-confirm at start)

- **Statute oracle:** California legislature (leginfo) — server-rendered, string-matchable. Fetch and quote; do not rely on training memory for the law. (Verifying §1950.5 verbatim is your *first* build task.)
- **Certified mail:** Lob API — test mode is free; fund the account for **one real letter** during the demo (~$8). Includes address verification.
- **Court form:** the official California SC-100 PDF from courts.ca.gov (has fillable form fields).
- **Address normalization:** US Census geocoder (no key).
- **Negotiation channel (optional):** Twilio WhatsApp sandbox (instant signup; pre-join phones before the event).
- **Vision:** use your own vision for reading the photographed deduction letter (handwriting included).
- **Deploy:** a real live URL (Vercel or Fly). The deployed URL is the deliverable; the gates run against it.

## The demo this build must serve

The live demo has the judge **play the landlord**: they handwrite a bogus deduction letter, photograph it; the agent flags each line against the verified statute with exact day-count math; the judge stonewalls over chat; the agent counters; then **Send → a real certified letter enters the USPS mail stream with a tracking number**; then a "deadline passed" action renders the filled SC-100. Build so that this exact sequence works flawlessly on the deployed URL. The single most important non-code prep is a funded Lob account and a real address I control for the live mailing.
