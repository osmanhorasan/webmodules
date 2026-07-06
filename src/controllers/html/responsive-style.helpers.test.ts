import { describe, expect, it } from "vitest";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import {
  readBreakpointOverrides,
  resolveEffectiveStyle,
  writeBreakpointOverride,
} from "./responsive-style.helpers";

describe("responsive-style.helpers", () => {
  it("stores and reads breakpoint overrides", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "color: red" } as Record<string, unknown>,
    });

    element = writeBreakpointOverride(element, "mobile", "font-size: 14px");
    const overrides = readBreakpointOverrides(element);
    expect(overrides.mobile).toBe("font-size: 14px");
  });

  it("resolveEffectiveStyle merges base and override", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "color: red; padding: 1rem" } as Record<string, unknown>,
    });
    element = writeBreakpointOverride(element, "mobile", "font-size: 14px");

    const effective = resolveEffectiveStyle(element, "mobile");
    expect(effective).toContain("color: red");
    expect(effective).toContain("font-size: 14px");
  });
});
