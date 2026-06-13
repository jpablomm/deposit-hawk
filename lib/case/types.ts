/** The case a tenant brings: who, how much, when, and what the landlord claimed. */

export type Address = {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  /** 2-letter state code */
  state: string;
  zip: string;
  phone?: string;
  email?: string;
};

/** Categories a claimed deduction can fall into. The first three are permissible
 * under §1950.5(b)(1)-(3); the rest are not (ordinary wear) or unsubstantiated. */
export type DeductionCategory =
  | "unpaid_rent"
  | "damage_beyond_wear"
  | "cleaning_to_movein"
  | "normal_wear"
  | "routine_repaint"
  | "upgrade_improvement"
  | "unspecified";

export type ClaimedDeduction = {
  label: string;
  /** non-negative integer cents */
  amountCents: number;
  category: DeductionCategory;
  /** 0..1 extraction confidence (from vision); below threshold -> needs review */
  confidence?: number;
};

export type DepositCase = {
  state: "CA";
  tenant: Address;
  landlord: Address;
  depositCents: number;
  moveOutDate: string;
  /** date landlord returned deposit / sent itemized statement; null if none */
  responseDate: string | null;
  asOfDate: string;
  amountReturnedCents: number;
  deductions: ClaimedDeduction[];
  /** explicit override; if undefined, bad faith is derived during adjudication */
  badFaithAsserted?: boolean;
  /** county where the small-claims case would be filed (for SC-100) */
  filingCounty?: string;
};
