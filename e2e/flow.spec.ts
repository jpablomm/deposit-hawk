import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * GATE: end-to-end + grounding. Drives the whole flow against baseURL (the live
 * URL when DEPLOY_URL is set): intake -> adjudication with verified citations ->
 * confirmation gate -> real certified letter with USPS tracking -> SC-100. The
 * grounding checks assert every reported status carries a tool-result id (Lob
 * letter id + USPS tracking) and that a verbatim statute quote is shown.
 */
test("intake → adjudicate → confirm → certified letter → SC-100", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Deposit Hawk" })).toBeVisible();

  // 0 — Landing screen: enter the flow.
  await page.getByTestId("start-btn").click();

  // 1 — Adjudicate the prefilled California demo case.
  await page.getByTestId("adjudicate-btn").click();

  // 2 — Verified math (deterministic, to the cent).
  await expect(page.getByTestId("wrongfully-withheld")).toHaveText("$2,000.00");
  await expect(page.getByTestId("max-recovery")).toHaveText("$6,000.00");

  // Grounding — a verbatim §1950.5 quote is shown, and the letter cites the section.
  await expect(page.getByTestId("citations")).toContainText(
    "No later than 21 calendar days after the tenant has vacated the premises"
  );
  await expect(page.getByTestId("letter-preview")).toContainText("§ 1950.5");

  // 3 — Human confirmation gate, then send.
  await page.getByTestId("send-btn").click();
  await expect(page.getByTestId("confirm-gate")).toBeVisible();
  await page.getByTestId("confirm-send-btn").click();

  // 4 — Real certified letter created: USPS tracking + Lob id (tool-result ids).
  await expect(page.getByTestId("sent-result")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId("tracking-number")).toHaveText(/\d{16,}/);
  await expect(page.getByTestId("letter-id")).toHaveText(/^ltr_/);

  // 5 — SC-100 generated from the case data. (Status copy is localized; "SC-100"
  // is the stable, language-independent token present in both ES and EN.)
  await page.getByTestId("sc100-btn").click();
  await expect(page.getByTestId("sc100-status")).toContainText("SC-100", {
    timeout: 45_000,
  });
});

/**
 * Photo intake: upload the landlord's deduction letter, Claude vision extracts
 * line items, and the extracted data flows into adjudication on the live URL.
 */
test("photo intake → vision extract → adjudicate", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("start-btn").click();
  await page
    .getByTestId("photo-input")
    .setInputFiles(path.join(process.cwd(), "tests/fixtures/deduction-letter.png"));

  // Vision extraction populates line items (live Anthropic call).
  await expect(page.getByTestId("extracted")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("extracted").locator("li").first()).toBeVisible();

  // Extracted data flows into adjudication and produces a real, non-zero demand.
  await page.getByTestId("adjudicate-btn").click();
  await expect(page.getByTestId("wrongfully-withheld")).toHaveText(/\$[1-9]/);
  await expect(page.getByTestId("letter-preview")).toContainText("§ 1950.5");
});
