/**
 * GATE: form oracle. Fills the official SC-100 with the demo case, then RE-PARSES
 * the generated PDF and asserts every populated field reads back exactly equal to
 * the case data. Exit 0 iff all fields match and the output is a real PDF.
 */
import { adjudicate } from "../../lib/adjudicate/california";
import { buildSc100Values } from "../../lib/sc100/fields";
import { fillSc100, readSc100Fields } from "../../lib/sc100/pdf";
import { loadSc100Source } from "../../lib/sc100/source";
import { DEMO_CASE } from "../../lib/case/demo";

async function main() {
  const adj = adjudicate(DEMO_CASE);
  const values = buildSc100Values(DEMO_CASE, adj);
  const names = Object.keys(values);

  const filled = await fillSc100(values, loadSc100Source());
  const readback = await readSc100Fields(filled, names);

  let failed = 0;
  for (const n of names) {
    const ok = readback[n] === values[n];
    if (!ok) failed++;
    const short = n.replace("SC-100[0].", "");
    console.log(
      `${ok ? "PASS" : "FAIL"}  ${short} = ${JSON.stringify((values[n] ?? "").slice(0, 44))}` +
        (ok ? "" : `  GOT ${JSON.stringify(readback[n])}`)
    );
  }

  const isPdf = Buffer.from(filled.subarray(0, 5)).toString("latin1").startsWith("%PDF");
  console.log(isPdf ? "PASS  output is a valid PDF" : "FAIL  output is not a PDF");

  if (failed > 0 || !isPdf) {
    console.log(`\n✗ form gate FAILED: ${failed} field mismatch(es).`);
    process.exit(1);
  }
  console.log(`\n✓ form gate PASSED: all ${names.length} populated fields re-parse equal to the case data.`);
  process.exit(0);
}

void main();
