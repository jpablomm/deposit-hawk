/**
 * GATE: act round-trip. Proves the real-world action works end to end against
 * Lob (test mode):
 *   1. Address verification round-trip returns "deliverable" (via Lob's
 *      documented test-mode simulation; real verification uses the live key).
 *   2. A certified letter object is created for the demo case -> ltr_ id + USPS
 *      tracking number.
 *   3. Its rendered PDF url returns a real PDF (%PDF magic, non-trivial size).
 * Exit 0 iff all three hold.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { adjudicate } from "../../lib/adjudicate/california";
import { buildDemandLetter } from "../../lib/letter/demand";
import { renderLetterHtml } from "../../lib/letter/html";
import { DEMO_CASE } from "../../lib/case/demo";
import {
  verifyAddress,
  createCertifiedLetter,
  fetchRenderedPdf,
  LOB_TEST_DELIVERABLE,
} from "../../lib/lob/client";

async function main() {
  let failed = 0;
  const fail = (m: string) => {
    console.log(`FAIL  ${m}`);
    failed++;
  };
  const pass = (m: string) => console.log(`PASS  ${m}`);

  // 1. Verification round-trip
  const v = await verifyAddress(LOB_TEST_DELIVERABLE);
  if (v.deliverable) pass(`address verification -> ${v.deliverability} (${v.primaryLine}, ${v.lastLine})`);
  else fail(`address verification returned ${v.deliverability}`);

  // 2. Create certified letter for the demo case
  const adj = adjudicate(DEMO_CASE);
  const letter = buildDemandLetter(DEMO_CASE, adj);
  const html = renderLetterHtml(letter.subject, letter.text);
  const created = await createCertifiedLetter({
    to: DEMO_CASE.landlord,
    from: DEMO_CASE.tenant,
    html,
    description: "Deposit Hawk act gate",
  });
  if (/^ltr_/.test(created.id)) pass(`letter created: ${created.id}`);
  else fail(`unexpected letter id: ${created.id}`);
  if (created.trackingNumber) pass(`USPS tracking number: ${created.trackingNumber} (${created.carrier}, eta ${created.expectedDeliveryDate})`);
  else fail("no tracking number returned");

  // 3. Rendered PDF is real
  const pdf = await fetchRenderedPdf(created.url);
  if (pdf.ok && pdf.isPdf && pdf.bytes > 1000) {
    pass(`rendered PDF: ${pdf.bytes} bytes, ${pdf.contentType}`);
  } else {
    fail(`render url not a valid PDF: status=${pdf.status} isPdf=${pdf.isPdf} bytes=${pdf.bytes}`);
  }

  if (failed > 0) {
    console.log(`\n✗ act gate FAILED (${failed} check(s)).`);
    process.exit(1);
  }
  console.log("\n✓ act gate PASSED: verification + certified letter + rendered PDF all real.");
  process.exit(0);
}

void main();
