import fc from "fast-check";
import { addDaysISO } from "../../lib/util/date";
import type { CaseInput } from "../../lib/math/types";

export const MOVE_OUT = "2026-01-15";
const money = fc.integer({ min: 0, max: 1_000_000 }); // up to $10,000

/** Random valid case where elapsed days from move-out is known, so tests can
 * assert against it. Exercises both responded and not-yet-responded branches. */
export const caseArb: fc.Arbitrary<CaseInput & { elapsed: number }> = fc
  .record({
    depositCents: money,
    elapsed: fc.integer({ min: 0, max: 400 }),
    responded: fc.boolean(),
    amountReturnedCents: money,
    deductions: fc.array(
      fc.record({
        label: fc.string(),
        amountCents: fc.integer({ min: 0, max: 500_000 }),
        lawful: fc.boolean(),
      }),
      { maxLength: 6 }
    ),
    badFaith: fc.boolean(),
  })
  .map((r) => {
    const effective = addDaysISO(MOVE_OUT, r.elapsed);
    return {
      elapsed: r.elapsed,
      depositCents: r.depositCents,
      moveOutDate: MOVE_OUT,
      responseDate: r.responded ? effective : null,
      asOfDate: effective,
      amountReturnedCents: r.amountReturnedCents,
      deductions: r.deductions,
      badFaith: r.badFaith,
    };
  });
