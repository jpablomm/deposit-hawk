import { describe, it, expect } from "vitest";
import { adjudicate } from "../../lib/adjudicate/california";
import { DEMO_CASE } from "../../lib/case/demo";
import type { DepositCase } from "../../lib/case/types";

describe("adjudicate — California demo case", () => {
  const adj = adjudicate(DEMO_CASE);

  it("classifies all three bogus deductions as unlawful", () => {
    expect(adj.rulings.every((r) => r.ruling === "unlawful")).toBe(true);
    expect(adj.needsReview).toBe(false);
  });

  it("finds bad faith (deadline missed) and the full deposit wrongfully withheld", () => {
    expect(adj.entitlement.deadlineMissed).toBe(true);
    expect(adj.badFaith).toBe(true);
    expect(adj.entitlement.wrongfullyWithheldCents).toBe(200_000);
    expect(adj.entitlement.statutoryDamagesMaxCents).toBe(400_000);
    expect(adj.entitlement.maxRecoveryCents).toBe(600_000);
  });

  it("cites the bad-faith provisions when bad faith is found", () => {
    const ids = adj.citations.map((c) => c.id);
    expect(ids).toContain("bad-faith-forfeiture");
    expect(ids).toContain("bad-faith-penalty");
  });
});

describe("adjudicate — compliant landlord", () => {
  const compliant: DepositCase = {
    ...DEMO_CASE,
    responseDate: "2026-05-20", // 19 days, on time
    asOfDate: "2026-05-20",
    amountReturnedCents: 150_000,
    deductions: [
      { label: "Unpaid rent", amountCents: 50_000, category: "unpaid_rent" },
    ],
  };
  const adj = adjudicate(compliant);

  it("no bad faith, nothing wrongfully withheld", () => {
    expect(adj.entitlement.deadlineMissed).toBe(false);
    expect(adj.badFaith).toBe(false);
    expect(adj.entitlement.wrongfullyWithheldCents).toBe(0); // 200000 - 150000 - 50000
  });
});

describe("adjudicate — needs review", () => {
  const uncertain: DepositCase = {
    ...DEMO_CASE,
    deductions: [
      { label: "misc (illegible)", amountCents: 80_000, category: "unspecified", confidence: 0.3 },
    ],
  };
  const adj = adjudicate(uncertain);

  it("routes low-confidence/unspecified items to needs_review, set aside from the firm demand", () => {
    expect(adj.rulings[0].ruling).toBe("needs_review");
    expect(adj.needsReview).toBe(true);
    // set aside (conceded) -> not part of the firm demand
    expect(adj.entitlement.wrongfullyWithheldCents).toBe(200_000 - 80_000);
  });
});
