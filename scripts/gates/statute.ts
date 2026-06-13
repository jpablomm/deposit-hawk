/**
 * GATE: statute oracle. Fetches CA Civ. Code §1950.5 LIVE this run and asserts
 * every quote in CA_CITATIONS is a verbatim substring of the fetched text. On
 * success, writes the normalized snapshot for the offline test. Exit 0 iff every
 * citation matched. This is what makes "no ungrounded citation" enforceable.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fetchStatute, normalizeStatuteText } from "../../lib/statute/fetch";
import { CA_CITATIONS } from "../../lib/statute/ca";
import { SNAPSHOT_PATH } from "../../lib/statute/snapshot";

async function main() {
  const fetchedAt = new Date().toISOString();
  const statute = await fetchStatute(fetchedAt);
  console.log(
    `Fetched ${statute.url}\n  status=${statute.status} normalized_len=${statute.normalized.length} at ${fetchedAt}\n`
  );

  let failed = 0;
  for (const c of CA_CITATIONS) {
    const needle = normalizeStatuteText(c.text);
    const ok = statute.normalized.includes(needle);
    if (!ok) failed++;
    console.log(
      `${ok ? "PASS" : "FAIL"}  ${c.subdivision} ${c.id}\n      "${c.text.slice(0, 72)}${c.text.length > 72 ? "…" : ""}"`
    );
  }

  if (failed > 0) {
    console.log(`\n✗ statute gate FAILED: ${failed}/${CA_CITATIONS.length} citations not found verbatim in live text.`);
    process.exit(1);
  }

  mkdirSync(dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(
    SNAPSHOT_PATH,
    JSON.stringify(
      { url: statute.url, fetchedAt, normalized: statute.normalized },
      null,
      2
    ) + "\n"
  );
  console.log(
    `\n✓ statute gate PASSED: all ${CA_CITATIONS.length} citations verbatim in live text. Snapshot -> ${SNAPSHOT_PATH}`
  );
  process.exit(0);
}

void main();
