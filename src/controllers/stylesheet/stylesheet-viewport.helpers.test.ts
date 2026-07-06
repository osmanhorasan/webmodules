import { describe, expect, it } from "vitest";
import { transformViewportMediaQueriesForCanvas } from "./stylesheet-viewport.helpers";

describe("transformViewportMediaQueriesForCanvas", () => {
  it("converts width-only media queries to container queries", () => {
    const css = `@media screen and (max-width: 768px) { .box { color: red; } }`;
    const out = transformViewportMediaQueriesForCanvas(css);
    expect(out).toContain("@container (max-width: 768px)");
    expect(out).not.toContain("@media");
  });

  it("leaves non-width media queries unchanged", () => {
    const css = `@media (prefers-color-scheme: dark) { .x { color: #fff; } }`;
    const out = transformViewportMediaQueriesForCanvas(css);
    expect(out).toContain("@media (prefers-color-scheme: dark)");
  });
});
