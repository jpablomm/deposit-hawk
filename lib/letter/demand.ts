/**
 * Deterministic demand-letter builder. Every sentence of statutory language is
 * interpolated from CA_CITATIONS verbatim text — there is no hand-written law in
 * this file — so gate:statute's "verbatim from live leginfo" guarantee carries
 * straight into the letter. Money comes from the math engine, not prose.
 */
import type { DepositCase, Address } from "../case/types";
import type { Adjudication } from "../adjudicate/california";
import { SECTION_LABEL, cite, getCitation, type CitationId } from "../statute/ca";

export const DEFAULT_RESPONSE_DAYS = 14;

export function formatUSD(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const c = (abs % 100).toString().padStart(2, "0");
  return `${neg ? "-" : ""}$${dollars}.${c}`;
}

function addressBlock(a: Address): string {
  const l2 = a.line2 ? `${a.line2}\n` : "";
  return `${a.name}\n${a.line1}\n${l2}${a.city}, ${a.state} ${a.zip}`;
}

export type DemandLetter = {
  subject: string;
  text: string;
  citationsUsed: CitationId[];
  demandCents: number;
  responseByDate: string;
};

export function buildDemandLetter(
  c: DepositCase,
  adj: Adjudication,
  responseDays = DEFAULT_RESPONSE_DAYS
): DemandLetter {
  const e = adj.entitlement;
  const used: CitationId[] = [];
  const q = (id: CitationId): string => {
    if (!used.includes(id)) used.push(id);
    return getCitation(id).text;
  };

  const lines: string[] = [];
  lines.push(c.asOfDate);
  lines.push("");
  lines.push(addressBlock(c.landlord));
  lines.push("");
  lines.push(`Re: Demand for return of security deposit — ${c.tenant.line1}, ${c.tenant.city}, ${c.tenant.state}`);
  lines.push("");
  lines.push(
    `I rented the premises at ${c.tenant.line1}, ${c.tenant.city}, ${c.tenant.state} ${c.tenant.zip} and vacated on ${c.moveOutDate}. You held a security deposit of ${formatUSD(c.depositCents)}.`
  );
  lines.push("");

  // Framework
  lines.push(
    `Under California Civil Code ${cite("deadline-21-days")}, "${q("deadline-21-days")}," the landlord must furnish "${q("itemized-statement")}," and ${q("return-remainder")}.`
  );
  lines.push(
    e.deadlineMissed
      ? `It has been ${e.daysElapsed} calendar days since I vacated — well beyond the 21-day deadline.`
      : `As of ${e.daysElapsed} calendar days since I vacated, that deadline ${e.daysElapsed <= e.deadlineDays ? "is approaching" : "has passed"}.`
  );
  lines.push("");

  // Per-deduction analysis
  const challenged = adj.rulings.filter((r) => r.ruling === "unlawful");
  if (challenged.length > 0) {
    lines.push("Your claimed deductions, and my response:");
    for (const r of challenged) {
      lines.push(
        `  • ${r.deduction.label} (${formatUSD(r.deduction.amountCents)}) — improper. ${r.rationale} See ${cite(r.citationId)}: "${q(r.citationId)}".`
      );
    }
    lines.push("");
  }
  const flagged = adj.rulings.filter((r) => r.ruling === "needs_review");
  if (flagged.length > 0) {
    lines.push(
      `The following item(s) are not itemized or substantiated and are reserved pending your documentation: ${flagged
        .map((r) => `${r.deduction.label} (${formatUSD(r.deduction.amountCents)})`)
        .join("; ")}.`
    );
    lines.push("");
  }

  // The demand
  const responseByDate = addDays(c.asOfDate, responseDays);
  lines.push(
    `Accordingly, I demand the return of ${formatUSD(e.wrongfullyWithheldCents)} that was wrongfully withheld, within ${responseDays} days of this letter (by ${responseByDate}).`
  );

  // Bad faith
  if (adj.badFaith) {
    lines.push("");
    lines.push(
      `Because the deposit was retained in bad faith, ${cite("bad-faith-forfeiture")} provides that "${q("bad-faith-forfeiture")}." Further, ${cite("bad-faith-penalty")} provides that such conduct "${q("bad-faith-penalty")}" — up to ${formatUSD(e.statutoryDamagesMaxCents)} in statutory damages here, at the court's discretion, as "${q("bad-faith-court-discretion")}."`
    );
  }

  lines.push("");
  lines.push(
    `If I do not receive ${formatUSD(e.wrongfullyWithheldCents)} by ${responseByDate}, I intend to file a claim in small claims court (Judicial Council form SC-100) seeking the wrongfully withheld amount and statutory damages.`
  );
  lines.push("");
  lines.push(`Sincerely,\n${c.tenant.name}`);
  lines.push("");
  lines.push(
    "— This letter is self-help document preparation with citations to primary law. It is not legal advice and does not create an attorney-client relationship."
  );

  return {
    subject: `Demand for return of security deposit (${SECTION_LABEL})`,
    text: lines.join("\n"),
    citationsUsed: used,
    demandCents: e.wrongfullyWithheldCents,
    responseByDate,
  };
}

function addDays(iso: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`bad date: ${iso}`);
  const base = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(base + days * 86_400_000).toISOString().slice(0, 10);
}
