import { describe, expect, it } from "vitest";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { ElementStyleController } from "./element-style.controllers";

describe("ElementStyleController", () => {
  it("applyStylePatch merges inline style properties", () => {
    const element = HTMLElementControllers.create("div", {
      attributes: { style: "padding: 1rem; color: red" } as Record<string, unknown>,
    });

    const next = ElementStyleController.applyStylePatch(
      element,
      "attributes.style.margin",
      "2rem",
    );

    const style = String((next.attributes as Record<string, unknown>).style);
    expect(style).toContain("padding: 1rem");
    expect(style).toContain("margin: 2rem");
    expect(style).toContain("color: red");
  });
});
