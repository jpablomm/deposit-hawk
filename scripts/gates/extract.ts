/**
 * GATE: vision extract. Sends the deduction-letter fixture image to Claude vision
 * and asserts it returns sane structured line items: a believable count, valid
 * categories, positive amounts, confidences in [0,1], a total close to the real
 * $2,000, and at least one ordinary-wear (non-permissible) charge. Proves the
 * real extraction works end to end, robustly enough to run on every gate pass.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { readFileSync } from "node:fs";
import { extractDeductions, VALID_CATEGORIES } from "../../lib/vision/extract";

async function main() {
  const base64 = readFileSync("tests/fixtures/deduction-letter.png").toString("base64");
  const { deductions, model } = await extractDeductions(base64, "image/png");

  console.log(`Model: ${model} — extracted ${deductions.length} line item(s):`);
  for (const d of deductions) {
    console.log(
      `  • ${d.label} — $${(d.amountCents / 100).toFixed(2)} — ${d.category} — conf ${d.confidence}`
    );
  }

  let failed = 0;
  const check = (ok: boolean, msg: string) => {
    console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`);
    if (!ok) failed++;
  };

  check(deductions.length >= 2 && deductions.length <= 6, `line item count (${deductions.length}) in [2,6]`);
  check(
    deductions.every(
      (d) =>
        d.label.length > 0 &&
        d.amountCents > 0 &&
        VALID_CATEGORIES.includes(d.category) &&
        typeof d.confidence === "number" &&
        d.confidence >= 0 &&
        d.confidence <= 1
    ),
    "every item is well-formed (label, amount>0, valid category, confidence in [0,1])"
  );
  const total = deductions.reduce((a, d) => a + d.amountCents, 0);
  check(total >= 180_000 && total <= 220_000, `total $${(total / 100).toFixed(2)} within 10% of $2,000.00`);
  const ordinaryWear = deductions.filter((d) =>
    ["normal_wear", "routine_repaint", "upgrade_improvement"].includes(d.category)
  );
  check(ordinaryWear.length >= 1, `at least one ordinary-wear/improper charge identified (${ordinaryWear.length})`);

  if (failed > 0) {
    console.log(`\n✗ extract gate FAILED (${failed} check(s)).`);
    process.exit(1);
  }
  console.log("\n✓ extract gate PASSED: Claude vision returned sane structured deductions.");
  process.exit(0);
}

void main();
