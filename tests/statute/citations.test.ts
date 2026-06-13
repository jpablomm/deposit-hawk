import { describe, it, expect } from "vitest";
import { CA_CITATIONS } from "../../lib/statute/ca";
import { normalizeStatuteText } from "../../lib/statute/fetch";
import { loadSnapshot } from "../../lib/statute/snapshot";

/**
 * Offline statute string-match (fast; runs in `npm test`). Verifies every quote
 * we're allowed to cite is verbatim-present in the last live-fetched snapshot.
 * gate:statute re-fetches LIVE and refreshes this snapshot — that's the
 * authoritative "this session" check; this guards regressions every turn.
 */
describe("CA §1950.5 citations are verbatim in the live-fetched snapshot", () => {
  const snap = loadSnapshot();

  it("snapshot is the right section and non-trivial", () => {
    expect(snap.url).toContain("1950.5");
    expect(snap.normalized.length).toBeGreaterThan(10000);
  });

  for (const c of CA_CITATIONS) {
    it(`${c.subdivision} ${c.id} — verbatim`, () => {
      expect(snap.normalized).toContain(normalizeStatuteText(c.text));
    });
  }

  it("every citation is well-formed", () => {
    for (const c of CA_CITATIONS) {
      expect(c.text.length, c.id).toBeGreaterThan(8);
      expect(c.subdivision, c.id).toMatch(/^\(/);
    }
  });
});
