import { describe, expect, it } from "vitest";
import type { Theme } from "../../../modules/theme/index";
import { createDimensionControl } from "./form-controls.helpers";

const TEST_THEME: Theme = {
  id: "test-theme" as Theme["id"],
  name: "Test",
  spacing: { sm: "0.5rem", md: "1rem" },
  radius: { sm: "4px", md: "8px" },
};

describe("createDimensionControl theme integration", () => {
  it("renders compact token picker for spacing preset", () => {
    const doc = document.implementation.createHTMLDocument("");

    const control = createDimensionControl({
      doc,
      preset: "spacing",
      compact: true,
      getTheme: () => TEST_THEME,
      onChange: () => undefined,
    });

    doc.body.appendChild(control.root);
    expect(control.root.classList.contains("has-token-select")).toBe(true);
    expect(control.root.querySelector(".wm-prop-token-select")).toBeTruthy();
  });

  it("rebuilds token options when theme preview refreshes", () => {
    const doc = document.implementation.createHTMLDocument("");

    const control = createDimensionControl({
      doc,
      preset: "radius",
      compact: true,
      getTheme: () => TEST_THEME,
      onChange: () => undefined,
    });

    const select = control.root.querySelector(
      ".wm-prop-token-select",
    ) as HTMLSelectElement;
    const before = select.options.length;
    control.refreshTokenPreview();
    expect(select.options.length).toBeGreaterThanOrEqual(before);
    expect([...select.options].some((opt) => opt.value.includes("var(--radius-"))).toBe(
      true,
    );
  });
});
