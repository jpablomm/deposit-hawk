/**
 * California Civil Code §1950.5 — the verbatim quotes Deposit Hawk is allowed to
 * cite. Every `text` below was copied from the live leginfo page and must remain
 * a verbatim substring of the fetched statute (enforced by gate:statute and the
 * offline snapshot test). Punctuation is ASCII; normalizeStatuteText() folds the
 * statute's curly quotes/dashes to ASCII before matching, so these match.
 *
 * The letter/adjudication layers may ONLY cite ids defined here — there is no
 * free-text legal language anywhere else — so if every id matches live text,
 * no citation in any generated letter can be ungrounded.
 */

export const SECTION_LABEL = "Cal. Civ. Code § 1950.5";

export type CitationId =
  | "deadline-21-days"
  | "itemized-statement"
  | "return-remainder"
  | "deduct-unpaid-rent"
  | "deduct-damage"
  | "deduct-cleaning"
  | "bad-faith-forfeiture"
  | "bad-faith-penalty"
  | "bad-faith-court-discretion";

export type Citation = {
  id: CitationId;
  topic: string;
  /** Subdivision as it appears in the live text, e.g. "(h)(1)". */
  subdivision: string;
  /** Verbatim quote — a substring of the live, normalized statute text. */
  text: string;
};

export const CA_CITATIONS: Citation[] = [
  {
    id: "deadline-21-days",
    topic: "21-day return deadline",
    subdivision: "(h)(1)",
    text: "No later than 21 calendar days after the tenant has vacated the premises",
  },
  {
    id: "itemized-statement",
    topic: "Itemized statement required",
    subdivision: "(h)(1)",
    text: "a copy of an itemized statement indicating the basis for, and the amount of, any security received and the disposition of the security",
  },
  {
    id: "return-remainder",
    topic: "Duty to return the remainder",
    subdivision: "(h)(1)",
    text: "shall return any remaining portion of the security to the tenant",
  },
  {
    id: "deduct-unpaid-rent",
    topic: "Permissible deduction: unpaid rent",
    subdivision: "(b)(1)",
    text: "default in the payment of rent",
  },
  {
    id: "deduct-damage",
    topic: "Permissible deduction: damage beyond ordinary wear and tear",
    subdivision: "(b)(2)",
    text: "The repair of damages to the premises, exclusive of ordinary wear and tear, caused by the tenant or by a guest or licensee of the tenant",
  },
  {
    id: "deduct-cleaning",
    topic: "Permissible deduction: cleaning to move-in condition",
    subdivision: "(b)(3)",
    text: "The cleaning of the premises upon termination of the tenancy necessary to return the unit to the same level of cleanliness it was in at the inception of the tenancy",
  },
  {
    id: "bad-faith-forfeiture",
    topic: "Bad-faith non-compliance forfeits the claim",
    subdivision: "(h)(7)",
    text: "The landlord shall not be entitled to claim any amount of the security if the landlord, in bad faith, fails to comply with this subdivision",
  },
  {
    id: "bad-faith-penalty",
    topic: "Statutory damages up to twice the deposit",
    subdivision: "(m)",
    text: "may subject the landlord or the landlord's successors in interest to statutory damages of up to twice the amount of the security, in addition to actual damages",
  },
  {
    id: "bad-faith-court-discretion",
    topic: "Court may award bad-faith damages when facts warrant",
    subdivision: "(m)",
    text: "The court may award damages for bad faith whenever the facts warrant that award, regardless of whether the injured party has specifically requested relief",
  },
];

export function getCitation(id: CitationId): Citation {
  const c = CA_CITATIONS.find((x) => x.id === id);
  if (!c) throw new Error(`unknown citation id: ${id}`);
  return c;
}

/** Render for a letter/UI, e.g. `Cal. Civ. Code § 1950.5(h)(1)`. */
export function cite(id: CitationId): string {
  return `${SECTION_LABEL}${getCitation(id).subdivision}`;
}
