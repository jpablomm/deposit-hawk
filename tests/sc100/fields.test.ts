import { describe, it, expect } from "vitest";
import { buildSc100Values, SC100_FIELD } from "../../lib/sc100/fields";
import { adjudicate } from "../../lib/adjudicate/california";
import { DEMO_CASE } from "../../lib/case/demo";

describe("buildSc100Values", () => {
  const values = buildSc100Values(DEMO_CASE, adjudicate(DEMO_CASE));

  it("maps the parties and county", () => {
    expect(values[SC100_FIELD.plaintiffName]).toBe("Alex Tenant");
    expect(values[SC100_FIELD.defendantName]).toBe("Pacific Property Management");
    expect(values[SC100_FIELD.county]).toBe("Santa Clara");
  });

  it("claim amount is the math engine's max recovery", () => {
    expect(values[SC100_FIELD.claimAmount]).toBe("$6,000.00");
  });

  it("explanation is grounded in a §1950.5 citation and the deposit amount", () => {
    expect(values[SC100_FIELD.whyOwed]).toContain("Cal. Civ. Code § 1950.5(h)(1)");
    expect(values[SC100_FIELD.whyOwed]).toContain("$2,000.00");
  });

  it("populates no empty values", () => {
    for (const [k, v] of Object.entries(values)) {
      expect(v, k).not.toBe("");
    }
  });
});
