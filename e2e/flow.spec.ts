import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * GATE: end-to-end + grounding. Drives the screen-by-screen wizard against baseURL
 * (the live URL when DEPLOY_URL is set): landing → intake → verdict (verified
 * citations) → letter (confirmation gate) → sent (real certified letter + USPS
 * tracking) → SC-100. Grounding: every reported status carries a tool-result id
 * (Lob letter id + USPS tracking) and a verbatim statute quote is shown.
 */
test("landing → intake → verdict → letter → sent → SC-100", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Deposit Hawk" })).toBeVisible();

  // 0 — Landing: enter the flow.
  await page.getByTestId("start-btn").click();

  // 1 — Intake → adjudicate (typed path) advances to the verdict screen.
  await page.getByTestId("adjudicate-btn").click();

  // 2 — Verdict screen: verified math (deterministic, to the cent).
  await expect(page.getByTestId("wrongfully-withheld")).toHaveText("$2,000.00");
  await expect(page.getByTestId("max-recovery")).toHaveText("$6,000.00");
  // Grounding — a verbatim §1950.5 quote is shown on the verdict screen.
  await expect(page.getByTestId("citations")).toContainText(
    "No later than 21 calendar days after the tenant has vacated the premises"
  );

  // Regression guard — screens SWITCH, they don't stack: prior-screen elements
  // (landing's start-btn, intake's deposit-input) must be unmounted on the verdict.
  await expect(page.getByTestId("start-btn")).toHaveCount(0);
  await expect(page.getByTestId("deposit-input")).toHaveCount(0);

  // 3 — Advance to the letter screen; the letter cites the section.
  await page.getByTestId("to-letter-btn").click();
  await expect(page.getByTestId("letter-preview")).toContainText("§ 1950.5");
  // The verdict screen has unmounted (not merely scrolled past).
  await expect(page.getByTestId("max-recovery")).toHaveCount(0);

  // 4 — Human confirmation gate, then send.
  await page.getByTestId("send-btn").click();
  await expect(page.getByTestId("confirm-gate")).toBeVisible();
  await page.getByTestId("confirm-send-btn").click();

  // 5 — Sent screen: real certified letter — USPS tracking + Lob id (tool-result ids).
  await expect(page.getByTestId("sent-result")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId("tracking-number")).toHaveText(/\d{16,}/);
  await expect(page.getByTestId("letter-id")).toHaveText(/^ltr_/);

  // 6 — SC-100 generated from the case data ("SC-100" is the stable, localized-safe token).
  await page.getByTestId("sc100-btn").click();
  await expect(page.getByTestId("sc100-status")).toContainText("SC-100", {
    timeout: 45_000,
  });
});

/**
 * Photo intake: upload the deduction letter on the intake screen, Claude vision
 * extracts line items on the reading screen, and the extracted data flows into
 * adjudication on the live URL.
 */
test("photo intake → reading/extract → verdict → letter", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("start-btn").click();
  await page
    .getByTestId("photo-input")
    .setInputFiles(path.join(process.cwd(), "tests/fixtures/deduction-letter.png"));

  // Reading screen: vision extraction populates line items (live Anthropic call).
  await expect(page.getByTestId("extracted")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("extracted").locator("li").first()).toBeVisible();

  // Extracted data flows into adjudication → verdict screen with a real, non-zero demand.
  await page.getByTestId("adjudicate-btn").click();
  await expect(page.getByTestId("wrongfully-withheld")).toHaveText(/\$[1-9]/);

  // Advance to the letter screen; it cites the statute.
  await page.getByTestId("to-letter-btn").click();
  await expect(page.getByTestId("letter-preview")).toContainText("§ 1950.5");
});
