import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Sub-path gate runs (e.g. `vitest run tests/math`) may be empty before
    // their milestone lands; don't hard-fail those. Real suites still assert.
    passWithNoTests: true,
  },
});
