/**
 * Source connectivity check — grounds the build by confirming every external
 * source we depend on actually responds THIS session. Run before relying on any
 * of them. Exits non-zero if any required source fails.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

type Check = { name: string; ok: boolean; detail: string };

const LEGINFO_1950_5 =
  "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=1950.5.";

async function checkLeginfo(): Promise<Check> {
  try {
    const res = await fetch(LEGINFO_1950_5, {
      headers: { "User-Agent": "deposit-hawk/0.1 (build connectivity check)" },
    });
    const body = await res.text();
    const hasSection = body.includes("1950.5");
    const hasDeposit = /deposit/i.test(body);
    const ok = res.ok && hasSection && hasDeposit;
    return {
      name: "leginfo — CA Civ. Code §1950.5",
      ok,
      detail: `status=${res.status} bytes=${body.length} matched[1950.5]=${hasSection} matched[deposit]=${hasDeposit}`,
    };
  } catch (e) {
    return { name: "leginfo", ok: false, detail: `error: ${(e as Error).message}` };
  }
}

async function checkLob(): Promise<Check> {
  const key = process.env.LOB_TEST_KEY;
  if (!key) return { name: "Lob", ok: false, detail: "LOB_TEST_KEY missing" };
  if (!key.startsWith("test_")) {
    return {
      name: "Lob",
      ok: false,
      detail: `expected a test_ secret key, got prefix "${key.slice(0, 5)}"`,
    };
  }
  try {
    const auth = Buffer.from(`${key}:`).toString("base64");
    const res = await fetch("https://api.lob.com/v1/addresses?limit=1", {
      headers: { Authorization: `Basic ${auth}` },
    });
    return { name: "Lob API (test mode)", ok: res.ok, detail: `status=${res.status}` };
  } catch (e) {
    return { name: "Lob", ok: false, detail: `error: ${(e as Error).message}` };
  }
}

async function checkAnthropic(): Promise<Check> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { name: "Anthropic", ok: false, detail: "ANTHROPIC_API_KEY missing" };
  try {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
    });
    let detail = `status=${res.status}`;
    if (res.ok) {
      const data = (await res.json()) as { data?: unknown[] };
      detail += ` models=${Array.isArray(data.data) ? data.data.length : 0}`;
    }
    return { name: "Anthropic API", ok: res.ok, detail };
  } catch (e) {
    return { name: "Anthropic", ok: false, detail: `error: ${(e as Error).message}` };
  }
}

async function main() {
  console.log("Deposit Hawk — source connectivity check\n");
  const checks = await Promise.all([checkLeginfo(), checkLob(), checkAnthropic()]);
  for (const c of checks) {
    console.log(`${c.ok ? "PASS" : "FAIL"}  ${c.name}\n      ${c.detail}`);
  }
  console.log(
    `\nVercel token present: ${process.env.VERCEL_TOKEN ? "yes" : "no"}`
  );
  const allOk = checks.every((c) => c.ok);
  console.log(allOk ? "\n✓ All required sources responded." : "\n✗ Some sources FAILED.");
  process.exit(allOk ? 0 : 1);
}

void main();
