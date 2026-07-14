import { describe, expect, it } from "vitest";
import {
  scopeCssToSelector,
  scopeSelector,
  scopeSelectorList,
} from "./stylesheet-scope.helpers";

const SCOPE = ".wm-canvas-viewport-inner";

describe("stylesheet scope", () => {
  it("scopes universal and html/body/:root", () => {
    expect(scopeSelector("*", SCOPE)).toBe(`${SCOPE}, ${SCOPE} *`);
    expect(scopeSelector("html", SCOPE)).toBe(SCOPE);
    expect(scopeSelector("body", SCOPE)).toBe(SCOPE);
    expect(scopeSelector(":root", SCOPE)).toBe(SCOPE);
    expect(scopeSelector("div", SCOPE)).toBe(`${SCOPE} div`);
  });

  it("scopes selector lists", () => {
    expect(scopeSelectorList("a, b", SCOPE)).toBe(`${SCOPE} a, ${SCOPE} b`);
  });

  it("scopes picnic-like reset without touching keyframes", () => {
    const css = `
* { box-sizing: border-box; }
html, body { margin: 0; }
.button { color: red; }
@keyframes spin { from { opacity: 0 } to { opacity: 1 } }
@media (min-width: 600px) {
  .card { display: flex; }
}
`;
    const out = scopeCssToSelector(css, SCOPE);
    expect(out).toContain(`${SCOPE}, ${SCOPE} *`);
    expect(out).toContain(`${SCOPE}, ${SCOPE}`);
    expect(out).toMatch(/margin:\s*0/);
    expect(out).toContain(`${SCOPE} .button`);
    expect(out).toContain("@keyframes spin");
    expect(out).not.toContain(`${SCOPE} @keyframes`);
    expect(out).toContain(`${SCOPE} .card`);
  });

  it("does not double-scope already scoped selectors", () => {
    expect(scopeSelector(`${SCOPE} .x`, SCOPE)).toBe(`${SCOPE} .x`);
  });
});
