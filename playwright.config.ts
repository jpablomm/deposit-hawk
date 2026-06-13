import { defineConfig, devices } from "@playwright/test";

// DEPLOY_URL targets the live deployment (the real deliverable). Without it, the
// suite builds+serves locally so the same gate runs in dev.
const deployUrl = process.env.DEPLOY_URL;
// Local port 3100 to avoid colliding with other dev servers on 3000.
const baseURL = deployUrl ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  retries: deployUrl ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL, headless: true, actionTimeout: 20_000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: deployUrl
    ? undefined
    : {
        command: "npm run start -- -p 3100",
        url: "http://localhost:3100",
        timeout: 120_000,
        reuseExistingServer: true,
      },
});
