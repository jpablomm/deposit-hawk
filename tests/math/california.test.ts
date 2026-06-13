import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { computeEntitlement, DEADLINE_DAYS } from "../../lib/math/california";
import { caseArb } from "./arb";

const RUNS = { numRuns: 2000 };

describe("computeEntitlement — invariants (property-based)", () => {
  it("all monetary outputs and day counts are integers (no float drift)", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        const e = computeEntitlement(c);
        for (const v of [
          e.daysElapsed,
          e.lawfulDeductionsCents,
          e.unlawfulDeductionsCents,
          e.wrongfullyWithheldCents,
          e.statutoryDamagesMaxCents,
          e.maxRecoveryCents,
        ]) {
          expect(Number.isInteger(v)).toBe(true);
        }
      }),
      RUNS
    );
  });

  it("daysElapsed and deadlineMissed track the 21-day rule", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        const e = computeEntitlement(c);
        expect(e.daysElapsed).toBe(c.elapsed);
        expect(e.deadlineDays).toBe(DEADLINE_DAYS);
        expect(e.deadlineMissed).toBe(c.elapsed > 21);
      }),
      RUNS
    );
  });

  it("lawful + unlawful equals the total of all deductions", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        const e = computeEntitlement(c);
        const total = c.deductions.reduce((a, d) => a + d.amountCents, 0);
        expect(e.lawfulDeductionsCents + e.unlawfulDeductionsCents).toBe(total);
      }),
      RUNS
    );
  });

  it("wrongfullyWithheld = max(0, deposit - returned - lawful), within [0, deposit]", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        const e = computeEntitlement(c);
        expect(e.wrongfullyWithheldCents).toBe(
          Math.max(0, c.depositCents - c.amountReturnedCents - e.lawfulDeductionsCents)
        );
        expect(e.wrongfullyWithheldCents).toBeGreaterThanOrEqual(0);
        expect(e.wrongfullyWithheldCents).toBeLessThanOrEqual(c.depositCents);
      }),
      RUNS
    );
  });

  it("statutory damages are 2x deposit iff bad faith; maxRecovery is the sum", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        const e = computeEntitlement(c);
        expect(e.statutoryDamagesMaxCents).toBe(c.badFaith ? 2 * c.depositCents : 0);
        expect(e.maxRecoveryCents).toBe(
          e.wrongfullyWithheldCents + e.statutoryDamagesMaxCents
        );
      }),
      RUNS
    );
  });

  it("increasing a lawful deduction never increases wrongfullyWithheld", () => {
    fc.assert(
      fc.property(caseArb, fc.integer({ min: 1, max: 500_000 }), (c, delta) => {
        const before = computeEntitlement(c).wrongfullyWithheldCents;
        const after = computeEntitlement({
          ...c,
          deductions: [...c.deductions, { label: "extra", amountCents: delta, lawful: true }],
        }).wrongfullyWithheldCents;
        expect(after).toBeLessThanOrEqual(before);
      }),
      RUNS
    );
  });

  it("returning at least the full deposit leaves nothing wrongfully withheld", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        const e = computeEntitlement({ ...c, amountReturnedCents: c.depositCents });
        expect(e.wrongfullyWithheldCents).toBe(0);
      }),
      RUNS
    );
  });
});

describe("computeEntitlement — worked examples", () => {
  it("$2000 deposit, 30 days, nothing returned, bad faith", () => {
    const e = computeEntitlement({
      depositCents: 200_000,
      moveOutDate: "2026-01-15",
      responseDate: null,
      asOfDate: "2026-02-14", // 30 days later
      amountReturnedCents: 0,
      deductions: [],
      badFaith: true,
    });
    expect(e.daysElapsed).toBe(30);
    expect(e.deadlineMissed).toBe(true);
    expect(e.wrongfullyWithheldCents).toBe(200_000);
    expect(e.statutoryDamagesMaxCents).toBe(400_000);
    expect(e.maxRecoveryCents).toBe(600_000);
  });

  it("day 21 exactly is on time; lawful deduction reduces what's owed", () => {
    const e = computeEntitlement({
      depositCents: 200_000,
      moveOutDate: "2026-01-15",
      responseDate: "2026-02-05", // exactly 21 days
      asOfDate: "2026-02-05",
      amountReturnedCents: 150_000,
      deductions: [{ label: "unpaid rent", amountCents: 50_000, lawful: true }],
      badFaith: false,
    });
    expect(e.daysElapsed).toBe(21);
    expect(e.deadlineMissed).toBe(false);
    expect(e.wrongfullyWithheldCents).toBe(0); // 200000 - 150000 - 50000
    expect(e.statutoryDamagesMaxCents).toBe(0);
  });

  it("bogus 'normal wear' deduction (unlawful) is owed back in full", () => {
    const e = computeEntitlement({
      depositCents: 180_000,
      moveOutDate: "2026-01-15",
      responseDate: "2026-02-20", // 36 days, late
      asOfDate: "2026-02-20",
      amountReturnedCents: 0,
      deductions: [{ label: "repaint (normal wear)", amountCents: 180_000, lawful: false }],
      badFaith: true,
    });
    expect(e.deadlineMissed).toBe(true);
    expect(e.unlawfulDeductionsCents).toBe(180_000);
    expect(e.wrongfullyWithheldCents).toBe(180_000);
    expect(e.maxRecoveryCents).toBe(180_000 + 360_000);
  });
});
