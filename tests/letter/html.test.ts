import { describe, it, expect } from "vitest";
import { renderLetterHtml } from "../../lib/letter/html";

describe("renderLetterHtml", () => {
  it("produces a full HTML doc with escaped subject and body, newlines -> <br/>", () => {
    const html = renderLetterHtml("Subj & <Demand>", "line1\nline2 <x>");
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain("Subj &amp; &lt;Demand&gt;");
    expect(html).toContain("line1<br/>line2 &lt;x&gt;");
  });
});
