/**
 * Gate runner — reads rubric.json and runs every gate marked "implemented".
 * Gates not yet built are reported PENDING (not failed). Exits non-zero if any
 * implemented gate fails. This is the machine-checkable definition of done.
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

let pass = 0;
let fail = 0;
let pending = 0;

for (const g of rubric.gates) {
  if (g.status !== "implemented") {
    console.log(`PENDING  [${g.id}] ${g.title}`);
    pending++;
    continue;
  }
  console.log(`\n──── running [${g.id}] ${g.title} ────`);
  try {
    execSync(g.command, { stdio: "inherit" });
    console.log(`PASS     [${g.id}]`);
    pass++;
  } catch {
    console.log(`FAIL     [${g.id}]`);
    fail++;
  }
}

console.log(`\n${pass} pass · ${fail} fail · ${pending} pending`);
process.exit(fail > 0 ? 1 : 0);
