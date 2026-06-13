import { describe, it, expect } from "vitest";
import { adjudicate } from "../../lib/adjudicate/california";
import { buildDemandLetter, formatUSD } from "../../lib/letter/demand";
import { getCitation } from "../../lib/statute/ca";
import { loadSnapshot } from "../../lib/statute/snapshot";
import { DEMO_CASE } from "../../lib/case/demo";

describe("buildDemandLetter", () => {
  const adj = adjudicate(DEMO_CASE);
  const letter = buildDemandLetter(DEMO_CASE, adj);
  const snap = loadSnapshot();

  it("demands the exact wrongfully-withheld amount from the math engine", () => {
    expect(letter.demandCents).toBe(200_000);
    expect(letter.text).toContain(formatUSD(200_000)); // "$2,000.00"
  });

  it("every statutory quote in the letter is verbatim from the live snapshot (grounded)", () => {
    expect(letter.citationsUsed.length).toBeGreaterThan(0);
    for (const id of letter.citationsUsed) {
      const quote = getCitation(id).text;
      expect(letter.text, `letter embeds ${id}`).toContain(quote);
      expect(snap.normalized, `${id} grounded in live text`).toContain(quote);
    }
  });

  it("invokes the bad-faith statutory-damages provision for this case", () => {
    expect(letter.citationsUsed).toContain("bad-faith-penalty");
    expect(letter.text).toContain(formatUSD(400_000)); // up to 2x
  });

  it("carries the not-legal-advice disclosure and points to SC-100", () => {
    expect(letter.text.toLowerCase()).toContain("not legal advice");
    expect(letter.text).toContain("SC-100");
  });
});

describe("formatUSD", () => {
  it("formats cents as grouped USD deterministically", () => {
    expect(formatUSD(0)).toBe("$0.00");
    expect(formatUSD(5)).toBe("$0.05");
    expect(formatUSD(200_000)).toBe("$2,000.00");
    expect(formatUSD(123_456_789)).toBe("$1,234,567.89");
  });
});
