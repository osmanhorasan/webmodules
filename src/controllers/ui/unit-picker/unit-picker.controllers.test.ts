import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { UnitPickerController, TOKEN_UNIT_VALUE } from "./unit-picker.controllers";

describe("unit-picker.controllers", () => {
  it("mounts size preset units", () => {
    const doc = new JSDOM("").window.document;
    const picker = UnitPickerController.mount({
      doc,
      preset: "spacing",
    });

    const options = Array.from(picker.select.options).map((opt) => opt.value);
    expect(options).toEqual(["px", "rem", "em", "%"]);
    expect(picker.select.classList.contains("wm-unit-picker")).toBe(true);
  });

  it("switches to var mode for theme tokens", () => {
    const doc = new JSDOM("").window.document;
    const picker = UnitPickerController.mount({
      doc,
      preset: "spacing",
    });

    picker.setTokenMode(true);
    expect(picker.isTokenMode()).toBe(true);
    expect(picker.getValue()).toBe(TOKEN_UNIT_VALUE);
    expect(picker.select.options[0]?.textContent).toBe("var");
  });
});
