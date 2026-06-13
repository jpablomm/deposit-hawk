/**
 * Adjudication: classify each claimed deduction against §1950.5(b), then feed the
 * deterministic math engine. Classification is a fixed category->ruling table
 * (no model in the loop); the model only ever *proposes* a category upstream.
 * Low-confidence or unspecified items are routed to needs_review and set aside
 * from the firm demand — never guessed into a legal claim.
 */
import type { CaseInput, Entitlement } from "../math/types";
import { computeEntitlement } from "../math/california";
import { type Citation, type CitationId, getCitation } from "../statute/ca";
import type { ClaimedDeduction, DeductionCategory, DepositCase } from "../case/types";

export type Ruling = "lawful" | "unlawful" | "needs_review";

const CONFIDENCE_THRESHOLD = 0.6;

const CATEGORY_RULES: Record<
  DeductionCategory,
  { ruling: Ruling; citationId: CitationId; rationale: string }
> = {
  unpaid_rent: {
    ruling: "lawful",
    citationId: "deduct-unpaid-rent",
    rationale: "Unpaid rent is a permissible deduction.",
  },
  damage_beyond_wear: {
    ruling: "lawful",
    citationId: "deduct-damage",
    rationale: "Repair of damage beyond ordinary wear and tear is permissible.",
  },
  cleaning_to_movein: {
    ruling: "lawful",
    citationId: "deduct-cleaning",
    rationale:
      "Cleaning necessary to return the unit to its move-in level of cleanliness is permissible.",
  },
  normal_wear: {
    ruling: "unlawful",
    citationId: "deduct-damage",
    rationale:
      "Ordinary wear and tear is expressly excluded from deductible repairs.",
  },
  routine_repaint: {
    ruling: "unlawful",
    citationId: "deduct-damage",
    rationale:
      "Routine repainting attributable to ordinary wear is not a permissible deduction.",
  },
  upgrade_improvement: {
    ruling: "unlawful",
    citationId: "deduct-damage",
    rationale:
      "Upgrades or improvements are not repair of damage caused by the tenant.",
  },
  unspecified: {
    ruling: "needs_review",
    citationId: "itemized-statement",
    rationale:
      "Not itemized or substantiated; flagged for human review rather than claimed.",
  },
};

export type DeductionRuling = {
  deduction: ClaimedDeduction;
  ruling: Ruling;
  citationId: CitationId;
  rationale: string;
};

export type Adjudication = {
  rulings: DeductionRuling[];
  entitlement: Entitlement;
  /** every citation referenced, deduped — drives the letter and the grounding gate */
  citations: Citation[];
  needsReview: boolean;
  badFaith: boolean;
  badFaithRationale: string;
};

function ruleFor(d: ClaimedDeduction): DeductionRuling {
  const rule = CATEGORY_RULES[d.category];
  const lowConfidence = d.confidence !== undefined && d.confidence < CONFIDENCE_THRESHOLD;
  const ruling: Ruling = lowConfidence ? "needs_review" : rule.ruling;
  return {
    deduction: d,
    ruling,
    citationId: lowConfidence ? "itemized-statement" : rule.citationId,
    rationale: lowConfidence
      ? "Low-confidence extraction; flagged for human review rather than claimed."
      : rule.rationale,
  };
}

function toCaseInput(c: DepositCase, rulings: DeductionRuling[], badFaith: boolean): CaseInput {
  return {
    depositCents: c.depositCents,
    moveOutDate: c.moveOutDate,
    responseDate: c.responseDate,
    asOfDate: c.asOfDate,
    amountReturnedCents: c.amountReturnedCents,
    // Concede lawful deductions and set aside needs_review (don't claim it yet);
    // challenged (unlawful) deductions are NOT conceded, so they're demanded back.
    deductions: rulings.map((r) => ({
      label: r.deduction.label,
      amountCents: r.deduction.amountCents,
      lawful: r.ruling === "lawful" || r.ruling === "needs_review",
    })),
    badFaith,
  };
}

export function adjudicate(c: DepositCase): Adjudication {
  const rulings = c.deductions.map(ruleFor);
  const hasUnlawful = rulings.some((r) => r.ruling === "unlawful");
  const needsReview = rulings.some((r) => r.ruling === "needs_review");

  // First pass to learn deadlineMissed, then derive bad faith and recompute.
  const probe = computeEntitlement(toCaseInput(c, rulings, false));
  const badFaith = c.badFaithAsserted ?? (probe.deadlineMissed || hasUnlawful);
  const entitlement = badFaith === probe.badFaith
    ? probe
    : computeEntitlement(toCaseInput(c, rulings, badFaith));

  const badFaithRationale = !badFaith
    ? "No bad-faith indicators (deadline met, no improper deductions identified)."
    : [
        probe.deadlineMissed
          ? `The 21-day deadline was missed (${entitlement.daysElapsed} days elapsed).`
          : null,
        hasUnlawful ? "One or more deductions are not permissible under §1950.5(b)." : null,
      ]
        .filter(Boolean)
        .join(" ");

  // Citations referenced by the letter: framework + per-ruling + bad-faith set.
  const ids = new Set<CitationId>([
    "deadline-21-days",
    "itemized-statement",
    "return-remainder",
  ]);
  for (const r of rulings) ids.add(r.citationId);
  if (badFaith) {
    ids.add("bad-faith-forfeiture");
    ids.add("bad-faith-penalty");
    ids.add("bad-faith-court-discretion");
  }
  const citations = [...ids].map(getCitation);

  return { rulings, entitlement, citations, needsReview, badFaith, badFaithRationale };
}
