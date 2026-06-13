import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * M0 smoke test — guards the machine-checkable DoD spec itself. The real
 * statute/math/form gates land in their milestones; this ensures rubric.json
 * stays well-formed so `npm run gates` keeps meaning what we think it means.
 */
describe("rubric.json (definition of done)", () => {
  const rubric = JSON.parse(readFileSync("rubric.json", "utf8"));

  it("has a non-empty definition of done", () => {
    expect(typeof rubric.definitionOfDone).toBe("string");
    expect(rubric.definitionOfDone.length).toBeGreaterThan(50);
  });

  it("declares the brief gates plus the vision-extract gate", () => {
    const ids = rubric.gates.map((g: { id: string }) => g.id).sort();
    expect(ids).toEqual(
      ["act", "e2e", "extract", "form", "grounding", "math", "statute"].sort()
    );
  });

  it("each gate has id, title, command, and a valid status", () => {
    for (const g of rubric.gates) {
      expect(g.id, "id").toBeTruthy();
      expect(g.title, `title for ${g.id}`).toBeTruthy();
      expect(g.command, `command for ${g.id}`).toMatch(/^npm run /);
      expect(["pending", "implemented"], `status for ${g.id}`).toContain(
        g.status
      );
    }
  });
});
