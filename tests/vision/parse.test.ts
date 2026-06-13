import { describe, it, expect } from "vitest";
import { mapExtraction } from "../../lib/vision/extract";
import { adjudicate } from "../../lib/adjudicate/california";
import { DEMO_CASE } from "../../lib/case/demo";

/** Offline extract test (runs in `npm test`): the pure mapping from the model's
 * tool output to validated ClaimedDeductions, and that low-confidence items flow
 * into adjudication as needs_review rather than being auto-claimed. */
describe("mapExtraction", () => {
  it("maps dollars to integer cents and preserves a valid category", () => {
    expect(
      mapExtraction({
        lineItems: [
          { label: "Repaint", amountDollars: 1200, category: "routine_repaint", confidence: 0.9 },
        ],
      })
    ).toEqual([
      { label: "Repaint", amountCents: 120_000, category: "routine_repaint", confidence: 0.9 },
    ]);
  });

  it("coerces an unknown category to unspecified", () => {
    const d = mapExtraction({
      lineItems: [{ label: "X", amountDollars: 10, category: "bogus", confidence: 0.5 }],
    });
    expect(d[0].category).toBe("unspecified");
  });

  it("drops items with empty label or non-positive amount", () => {
    expect(
      mapExtraction({
        lineItems: [
          { label: "", amountDollars: 10, category: "normal_wear", confidence: 0.9 },
          { label: "Y", amountDollars: 0, category: "normal_wear", confidence: 0.9 },
          { label: "Z", amountDollars: -5, category: "normal_wear", confidence: 0.9 },
        ],
      })
    ).toEqual([]);
  });

  it("clamps confidence to [0,1] and defaults non-numeric to 0", () => {
    const d = mapExtraction({
      lineItems: [
        { label: "A", amountDollars: 1, category: "normal_wear", confidence: 5 },
        { label: "B", amountDollars: 1, category: "normal_wear", confidence: "x" },
      ],
    });
    expect(d[0].confidence).toBe(1);
    expect(d[1].confidence).toBe(0);
  });

  it("returns [] for malformed input", () => {
    expect(mapExtraction({})).toEqual([]);
    expect(mapExtraction(null)).toEqual([]);
  });
});

describe("extracted data flows into adjudication", () => {
  it("routes a low-confidence item to needs_review (never auto-claimed)", () => {
    const deductions = mapExtraction({
      lineItems: [
        { label: "illegible charge", amountDollars: 800, category: "normal_wear", confidence: 0.3 },
      ],
    });
    const adj = adjudicate({ ...DEMO_CASE, deductions });
    expect(adj.rulings[0].ruling).toBe("needs_review");
    expect(adj.needsReview).toBe(true);
  });

  it("high-confidence ordinary-wear charges are challenged as unlawful", () => {
    const deductions = mapExtraction({
      lineItems: [
        { label: "repaint", amountDollars: 1200, category: "routine_repaint", confidence: 0.95 },
      ],
    });
    const adj = adjudicate({ ...DEMO_CASE, deductions });
    expect(adj.rulings[0].ruling).toBe("unlawful");
  });
});
