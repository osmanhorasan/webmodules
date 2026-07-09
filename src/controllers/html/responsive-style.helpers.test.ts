import { describe, expect, it } from "vitest";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import {
  isPropertyModifiedOnLayer,
  readBreakpointOverrides,
  resolveEffectiveStyle,
  styleEditPresetToViewport,
  viewportToStyleEditPreset,
  writeBreakpointOverride,
} from "./responsive-style.helpers";
import { isFieldInherited } from "../ui/style-controls/style-field-state.helpers";
import type { StyleFieldDef } from "./element-style.controllers";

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

  it("isPropertyModifiedOnLayer detects layer-specific values", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "color: red" } as Record<string, unknown>,
    });
    expect(isPropertyModifiedOnLayer(element, "base", "color")).toBe(true);
    expect(isPropertyModifiedOnLayer(element, "base", "margin")).toBe(false);

    element = writeBreakpointOverride(element, "mobile", "font-size: 14px");
    expect(isPropertyModifiedOnLayer(element, "mobile", "font-size")).toBe(true);
    expect(isPropertyModifiedOnLayer(element, "mobile", "color")).toBe(false);
  });

  it("viewportToStyleEditPreset maps desktop separately from base", () => {
    expect(viewportToStyleEditPreset("mobile")).toBe("mobile");
    expect(viewportToStyleEditPreset("tablet")).toBe("tablet");
    expect(viewportToStyleEditPreset("desktop")).toBe("desktop");
    expect(viewportToStyleEditPreset("full")).toBe("base");
    expect(styleEditPresetToViewport("desktop")).toBe("desktop");
    expect(styleEditPresetToViewport("base")).toBe("full");
  });

  it("desktop override is stored and merged", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "padding: 1rem" } as Record<string, unknown>,
    });
    element = writeBreakpointOverride(element, "desktop", "padding: 2rem");
    const overrides = readBreakpointOverrides(element);
    expect(overrides.desktop).toBe("padding: 2rem");
    const effective = resolveEffectiveStyle(element, "desktop");
    expect(effective).toContain("padding: 2rem");
  });

  it("isFieldInherited is true when value comes from base on override layer", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "color: blue" } as Record<string, unknown>,
    });
    element = writeBreakpointOverride(element, "mobile", "font-size: 12px");
    const field: StyleFieldDef = {
      cssProp: "color",
      path: "style.color",
      label: "Text color",
      sectionId: "typography",
      section: "Typography",
      type: "color",
    };
    expect(isFieldInherited(element, "mobile", field)).toBe(true);
    expect(isFieldInherited(element, "base", field)).toBe(false);
  });
});
