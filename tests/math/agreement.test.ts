import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { computeEntitlement as primary } from "../../lib/math/california";
import { computeEntitlement as independent } from "../../lib/math/california.independent";
import { caseArb } from "./arb";

/**
 * The math gate's keystone: two implementations of §1950.5 — the primary and an
 * independent one written from the statute text alone by a fresh context that
 * never saw the primary — must agree on EVERY output field, to the cent, across
 * thousands of randomized cases. If they ever diverge, the math is suspect.
 */
describe("primary vs independent §1950.5 implementations", () => {
  it("agree on every field across 5000 random cases (to the cent)", () => {
    fc.assert(
      fc.property(caseArb, (c) => {
        expect(independent(c)).toEqual(primary(c));
      }),
      { numRuns: 5000 }
    );
  });
});
