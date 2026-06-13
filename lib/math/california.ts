/**
 * PRIMARY implementation of the CA Civ. Code §1950.5 deposit entitlement math.
 * Deterministic, integer cents only — the model never computes these numbers.
 * Cross-checked to the cent against lib/math/california.independent.ts (written
 * from the statute text alone) via tests/math/agreement.test.ts.
 *
 * Statutory basis (all verbatim-verified by gate:statute):
 *  - §1950.5(h)(1): deposit + itemized statement due "No later than 21 calendar
 *    days after the tenant has vacated the premises".
 *  - §1950.5(b)(1)-(3): only rent default / damage beyond ordinary wear and
 *    tear / cleaning to move-in condition are deductible.
 *  - §1950.5(m): bad-faith retention -> "statutory damages of up to twice the
 *    amount of the security, in addition to actual damages".
 */
import type { CaseInput, Entitlement } from "./types";
import { daysBetween } from "../util/date";

export const DEADLINE_DAYS = 21;

function sumCents(xs: { amountCents: number }[]): number {
  return xs.reduce((acc, x) => acc + x.amountCents, 0);
}

export function computeEntitlement(input: CaseInput): Entitlement {
  const effectiveDate = input.responseDate ?? input.asOfDate;
  const daysElapsed = daysBetween(input.moveOutDate, effectiveDate);
  const deadlineMissed = daysElapsed > DEADLINE_DAYS;

  const lawfulDeductionsCents = sumCents(
    input.deductions.filter((d) => d.lawful)
  );
  const unlawfulDeductionsCents = sumCents(
    input.deductions.filter((d) => !d.lawful)
  );

  // Actual damages: the deposit not given back and not justified by a lawful
  // deduction. Cannot be negative (landlord owes nothing extra from the deposit).
  const wrongfullyWithheldCents = Math.max(
    0,
    input.depositCents - input.amountReturnedCents - lawfulDeductionsCents
  );

  const statutoryDamagesMaxCents = input.badFaith ? 2 * input.depositCents : 0;
  const maxRecoveryCents = wrongfullyWithheldCents + statutoryDamagesMaxCents;

  return {
    daysElapsed,
    deadlineDays: DEADLINE_DAYS,
    deadlineMissed,
    depositCents: input.depositCents,
    amountReturnedCents: input.amountReturnedCents,
    lawfulDeductionsCents,
    unlawfulDeductionsCents,
    wrongfullyWithheldCents,
    badFaith: input.badFaith,
    statutoryDamagesMaxCents,
    maxRecoveryCents,
  };
}
