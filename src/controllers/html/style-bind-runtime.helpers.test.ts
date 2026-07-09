import { describe, expect, it } from "vitest";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import {
  mergeStyleBindsIntoCss,
  resolveThemeBindValue,
} from "./style-bind-runtime.helpers";
import { writeStyleFieldBind } from "../ui/style-controls/style-bind.helpers";
import { DEFAULT_LIGHT_THEME } from "../../modules/theme/theme.defaults";

describe("style-bind-runtime.helpers", () => {
  it("resolves theme bind to css var reference", () => {
    const theme = {
      ...DEFAULT_LIGHT_THEME,
      colors: { primary: "#2563eb" },
    };
    expect(resolveThemeBindValue("theme.primary", theme)).toBe("#2563eb");
    expect(resolveThemeBindValue("theme:--color-primary", theme)).toBe("#2563eb");
  });

  it("merges bind values into inline style", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "padding: 1rem" } as Record<string, unknown>,
    });
    element = writeStyleFieldBind(element, "color", "theme.primary");
    const binds = { color: "theme.primary" };
    const theme = {
      ...DEFAULT_LIGHT_THEME,
      colors: { primary: "#ff0000" },
    };
    const merged = mergeStyleBindsIntoCss("padding: 1rem", binds, { theme });
    expect(merged).toContain("padding: 1rem");
    expect(merged).toContain("color: #ff0000");
  });
});
