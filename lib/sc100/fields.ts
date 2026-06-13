/**
 * Maps a DepositCase + Adjudication to official SC-100 form-field values. Pure
 * (no PDF library), so it's testable and importable anywhere. Field names were
 * read from the official courts.ca.gov SC-100 via MuPDF. Explanatory text is
 * grounded in §1950.5 citations; the claim amount comes from the math engine.
 */
import type { DepositCase } from "../case/types";
import type { Adjudication } from "../adjudicate/california";
import { formatUSD } from "../letter/demand";
import { cite } from "../statute/ca";

const P = "SC-100[0].Page2[0].List1[0].Item1[0].";
const D = "SC-100[0].Page2[0].List2[0].item2[0].";

export const SC100_FIELD = {
  county: "SC-100[0].Page1[0].CaptionRight[0].County[0].CourtInfo[0]",
  plaintiffName: P + "PlaintiffName1[0]",
  plaintiffPhone: P + "PlaintiffPhone1[0]",
  plaintiffAddress: P + "PlaintiffAddress1[0]",
  plaintiffCity: P + "PlaintiffCity1[0]",
  plaintiffState: P + "PlaintiffState1[0]",
  plaintiffZip: P + "PlaintiffZip1[0]",
  plaintiffEmail: P + "EmailAdd1[0]",
  defendantName: D + "DefendantName1[0]",
  defendantAddress: D + "DefendantAddress1[0]",
  defendantCity: D + "DefendantCity1[0]",
  defendantState: D + "DefendantState1[0]",
  defendantZip: D + "DefendantZip1[0]",
  claimAmount: "SC-100[0].Page2[0].List3[0].PlaintiffClaimAmount1[0]",
  whyOwed: "SC-100[0].Page2[0].List3[0].Lia[0].FillField2[0]",
  howCalculated: "SC-100[0].Page3[0].List3[0].Lic[0].FillField1[0]",
} as const;

function whyOwed(c: DepositCase, adj: Adjudication): string {
  const e = adj.entitlement;
  return (
    `Landlord withheld my ${formatUSD(c.depositCents)} security deposit and did not return it within 21 calendar days as required by California Civil Code ${cite("deadline-21-days")}; ${e.daysElapsed} days have elapsed. ` +
    `The claimed deductions are for ordinary wear and tear, which is not a permissible deduction. ` +
    `Under ${cite("bad-faith-penalty")}, bad-faith retention may subject the landlord to statutory damages of up to twice the deposit.`
  );
}

function howCalculated(adj: Adjudication): string {
  const e = adj.entitlement;
  return (
    `${formatUSD(e.wrongfullyWithheldCents)} security deposit wrongfully withheld + up to ${formatUSD(e.statutoryDamagesMaxCents)} statutory damages ` +
    `(twice the deposit under ${cite("bad-faith-penalty")}) = ${formatUSD(e.maxRecoveryCents)}.`
  );
}

/** Field -> value map, omitting empty values (those fields are left blank). */
export function buildSc100Values(c: DepositCase, adj: Adjudication): Record<string, string> {
  const e = adj.entitlement;
  const all: Record<string, string> = {
    [SC100_FIELD.county]: c.filingCounty ?? "",
    [SC100_FIELD.plaintiffName]: c.tenant.name,
    [SC100_FIELD.plaintiffPhone]: c.tenant.phone ?? "",
    [SC100_FIELD.plaintiffAddress]: c.tenant.line1,
    [SC100_FIELD.plaintiffCity]: c.tenant.city,
    [SC100_FIELD.plaintiffState]: c.tenant.state,
    [SC100_FIELD.plaintiffZip]: c.tenant.zip,
    [SC100_FIELD.plaintiffEmail]: c.tenant.email ?? "",
    [SC100_FIELD.defendantName]: c.landlord.name,
    [SC100_FIELD.defendantAddress]: c.landlord.line1,
    [SC100_FIELD.defendantCity]: c.landlord.city,
    [SC100_FIELD.defendantState]: c.landlord.state,
    [SC100_FIELD.defendantZip]: c.landlord.zip,
    [SC100_FIELD.claimAmount]: formatUSD(e.maxRecoveryCents),
    [SC100_FIELD.whyOwed]: whyOwed(c, adj),
    [SC100_FIELD.howCalculated]: howCalculated(adj),
  };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== ""));
}
