import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The bundled official SC-100 (downloaded from courts.ca.gov). Kept in-repo so
 * neither the gate nor the deployed app depends on courts.ca.gov at runtime. */
export const SC100_PATH = join(process.cwd(), "data/forms/sc100.pdf");

export function loadSc100Source(): Uint8Array {
  return new Uint8Array(readFileSync(SC100_PATH));
}
