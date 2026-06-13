import { readFileSync } from "node:fs";

/** Last live-verified normalized §1950.5 text. Written by gate:statute after a
 * successful live verbatim match; read by the offline citation test so the Stop
 * hook's `npm test` can string-match without re-fetching every turn. */
export const SNAPSHOT_PATH = "data/statute/ca-civ-1950.5.json";

export type StatuteSnapshot = {
  url: string;
  fetchedAt: string;
  normalized: string;
};

export function loadSnapshot(): StatuteSnapshot {
  return JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8")) as StatuteSnapshot;
}
