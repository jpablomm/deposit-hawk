/**
 * Independent reimplementation of the California Civil Code §1950.5
 * security-deposit entitlement math.
 *
 * This file is written from the statute and the type contract in `./types`
 * only. It shares NO computation with the primary implementation, so the two
 * can be compared field by field.
 *
 * All money is INTEGER CENTS. Only integer arithmetic is used; no fractional
 * cents are ever introduced. The function is pure: no I/O, no Date.now().
 */

import type { CaseInput, Entitlement } from "./types";

/**
 * Whole calendar days between two "YYYY-MM-DD" dates, computed in UTC.
 *
 * Both inputs are parsed as UTC midnight, so the difference is an exact
 * multiple of one day and is unaffected by local time zones or DST. Returns
 * (to - from) in days. Self-contained: does not use the project's date util.
 */
function wholeCalendarDaysUTC(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map((part) => Number(part));
  const [ty, tm, td] = to.split("-").map((part) => Number(part));

  // Date.UTC uses 0-based months.
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

export function computeEntitlement(input: CaseInput): Entitlement {
  // §1950.5(h)(1): deposit balance + itemized statement due "No later than 21
  // calendar days after the tenant has vacated the premises."
  const deadlineDays = 21;

  // Effective date = responseDate if present, otherwise the as-of date.
  const effectiveDate = input.responseDate !== null ? input.responseDate : input.asOfDate;
  const daysElapsed = wholeCalendarDaysUTC(input.moveOutDate, effectiveDate);

  // Exactly 21 days is on time; only strictly greater misses the deadline.
  const deadlineMissed = daysElapsed > deadlineDays;

  // §1950.5(b)(1)-(3): only lawful deductions reduce what must be returned.
  let lawfulDeductionsCents = 0;
  let unlawfulDeductionsCents = 0;
  for (const deduction of input.deductions) {
    if (deduction.lawful) {
      lawfulDeductionsCents += deduction.amountCents;
    } else {
      unlawfulDeductionsCents += deduction.amountCents;
    }
  }

  // Actual damages: deposit not returned and not justified by a lawful
  // deduction. Never negative.
  const wrongfullyWithheldCents = Math.max(
    0,
    input.depositCents - input.amountReturnedCents - lawfulDeductionsCents,
  );

  // §1950.5(m): bad-faith retention "may subject the landlord ... to statutory
  // damages of up to twice the amount of the security, in addition to actual
  // damages."
  const statutoryDamagesMaxCents = input.badFaith ? 2 * input.depositCents : 0;

  const maxRecoveryCents = wrongfullyWithheldCents + statutoryDamagesMaxCents;

  return {
    daysElapsed,
    deadlineDays,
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
