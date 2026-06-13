/** One-off: render a clean landlord deduction-letter PNG fixture via Chromium,
 * used by the extract gate and the e2e vision step. Re-run to regenerate. */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { font-family: Georgia, "Times New Roman", serif; color:#111; margin:0; padding:64px; width:760px; font-size:16px; line-height:1.6; background:#fff; }
  h1 { font-size:20px; margin:0 0 4px; }
  .muted { color:#444; }
  table { width:100%; border-collapse:collapse; margin:20px 0; }
  td { padding:8px 4px; border-bottom:1px solid #ddd; }
  td.amt { text-align:right; font-variant-numeric:tabular-nums; }
  .total { font-weight:bold; }
</style></head><body>
  <h1>Pacific Property Management</h1>
  <p class="muted">1 Dr Carlton B Goodlett Pl, San Francisco, CA 94102</p>
  <p>Date: June 1, 2026</p>
  <p>Re: Security Deposit Disposition — Unit at 1600 Amphitheatre Pkwy, Mountain View, CA</p>
  <p>Dear Tenant,</p>
  <p>Your security deposit of <strong>$2,000.00</strong> has been withheld in full to cover the following charges:</p>
  <table>
    <tr><td>Repainting walls (normal fading and wear)</td><td class="amt">$1,200.00</td></tr>
    <tr><td>Patching nail holes and minor scuffs</td><td class="amt">$500.00</td></tr>
    <tr><td>Carpet replacement — upgrade to laminate flooring</td><td class="amt">$300.00</td></tr>
    <tr class="total"><td>Total charges</td><td class="amt">$2,000.00</td></tr>
  </table>
  <p>Accordingly, no portion of the deposit will be refunded.</p>
  <p>Sincerely,<br/>Pacific Property Management</p>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 888, height: 1100 } });
await page.setContent(html, { waitUntil: "networkidle" });
const buf = await page.screenshot({ fullPage: true });
await browser.close();

mkdirSync("tests/fixtures", { recursive: true });
writeFileSync("tests/fixtures/deduction-letter.png", buf);
console.log(`wrote tests/fixtures/deduction-letter.png (${buf.length} bytes)`);
