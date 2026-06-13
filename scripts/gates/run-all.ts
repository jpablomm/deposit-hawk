/**
 * Gate runner — reads rubric.json and runs every gate marked "implemented".
 * Gates not yet built are reported PENDING (not failed). Exits non-zero if any
 * implemented gate fails. This is the machine-checkable definition of done.
 *
 * Usage: npm run gates -- --url=<deployed-url>
 *   The url is passed to child gates as DEPLOY_URL (the e2e gate targets it).
 * Gates that share a command (e2e + grounding) run once; the result is reused.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

type Gate = {
  id: string;
  title: string;
  command: string;
  status: "pending" | "implemented";
};
type Rubric = { gates: Gate[] };

const rubric = JSON.parse(readFileSync("rubric.json", "utf8")) as Rubric;

const urlArg = process.argv.find((a) => a.startsWith("--url="));
const deployUrl = urlArg ? urlArg.slice("--url=".length) : process.env.DEPLOY_URL;
const childEnv = { ...process.env, ...(deployUrl ? { DEPLOY_URL: deployUrl } : {}) };

if (deployUrl) console.log(`Target URL: ${deployUrl}\n`);
else console.log("No --url given; e2e gate (if implemented) will use localhost.\n");

let pass = 0;
let fail = 0;
let pending = 0;
const ran = new Map<string, boolean>(); // command -> success, to dedupe shared commands

for (const g of rubric.gates) {
  if (g.status !== "implemented") {
    console.log(`PENDING  [${g.id}] ${g.title}`);
    pending++;
    continue;
  }
  if (ran.has(g.command)) {
    const ok = ran.get(g.command)!;
    console.log(`${ok ? "PASS" : "FAIL"}     [${g.id}] (reused: ${g.command})`);
    ok ? pass++ : fail++;
    continue;
  }
  console.log(`\n──── running [${g.id}] ${g.title} ────`);
  let ok = false;
  try {
    execSync(g.command, { stdio: "inherit", env: childEnv });
    ok = true;
    console.log(`PASS     [${g.id}]`);
    pass++;
  } catch {
    console.log(`FAIL     [${g.id}]`);
    fail++;
  }
  ran.set(g.command, ok);
}

console.log(`\n${pass} pass · ${fail} fail · ${pending} pending`);
process.exit(fail > 0 ? 1 : 0);
