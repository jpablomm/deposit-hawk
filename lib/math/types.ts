/** Shared types for the §1950.5 entitlement math. PURE TYPES ONLY — no logic —
 * so the primary and the independent reimplementation can be compared field by
 * field without sharing any computation. */

export type Deduction = {
  label: string;
  /** non-negative integer cents */
  amountCents: number;
  /** classified as a permissible deduction under §1950.5(b)(1)-(4)? */
  lawful: boolean;
};

export type CaseInput = {
  /** non-negative integer cents */
  depositCents: number;
  /** date the tenant vacated, "YYYY-MM-DD" */
  moveOutDate: string;
  /** date the landlord returned the deposit / sent the itemized statement; null if none yet */
  responseDate: string | null;
  /** evaluation date ("today"), used to measure elapsed time when responseDate is null */
  asOfDate: string;
  /** amount the landlord has already returned, non-negative integer cents */
  amountReturnedCents: number;
  deductions: Deduction[];
  /** whether bad-faith retention is asserted (drives the statutory-damages exposure) */
  badFaith: boolean;
};

export type Entitlement = {
  daysElapsed: number;
  deadlineDays: number;
  deadlineMissed: boolean;
  depositCents: number;
  amountReturnedCents: number;
  lawfulDeductionsCents: number;
  unlawfulDeductionsCents: number;
  /** actual damages: deposit not returned and not justified by a lawful deduction */
  wrongfullyWithheldCents: number;
  badFaith: boolean;
  /** statutory maximum: up to twice the deposit, only if bad faith asserted */
  statutoryDamagesMaxCents: number;
  /** wrongfullyWithheld + statutoryDamagesMax (max court exposure) */
  maxRecoveryCents: number;
};
