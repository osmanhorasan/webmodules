import { describe, expect, it } from "vitest";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { ElementStyleController } from "./element-style.controllers";

describe("ElementStyleController", () => {
  it("applyStylePatch merges inline style properties on base layer", () => {
    const element = HTMLElementControllers.create("div", {
      attributes: { style: "padding: 1rem; color: red" } as Record<string, unknown>,
    });

    const next = ElementStyleController.applyStylePatch(
      element,
      "style.margin",
      "2rem",
      "base",
    );

    const attrs = next.attributes as Record<string, unknown>;
    const style = String(attrs.style);
    expect(style).toContain("padding: 1rem");
    expect(style).toContain("margin: 2rem");
    expect(style).toContain("color: red");
  });

  it("applyStylePatch writes mobile override separately from base", () => {
    const element = HTMLElementControllers.create("div", {
      attributes: { style: "color: red" } as Record<string, unknown>,
    });

    const next = ElementStyleController.applyStylePatch(
      element,
      "style.fontSize",
      "14px",
      "mobile",
    );

    const attrs = next.attributes as Record<string, unknown>;
    expect(String(attrs.style)).toContain("color: red");
    expect(String(attrs["data-wm-style-breakpoints"])).toContain("mobile");
  });
});
