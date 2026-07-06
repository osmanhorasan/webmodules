import { describe, expect, it } from "vitest";
import {
  applyStyleProperty,
  mergeStyles,
  parseInlineStyle,
  stringifyInlineStyle,
} from "./inline-style.helpers";

describe("inline-style.helpers", () => {
  it("parseInlineStyle reads css properties", () => {
    const parsed = parseInlineStyle("padding: 1rem; color: red");
    expect(parsed.padding).toBe("1rem");
    expect(parsed.color).toBe("red");
  });

  it("applyStyleProperty merges and removes values", () => {
    const next = applyStyleProperty("padding: 1rem; color: red", "margin", "2rem");
    expect(next).toContain("margin: 2rem");
    expect(next).toContain("padding: 1rem");

    const cleared = applyStyleProperty(next, "color", "");
    expect(cleared).not.toContain("color:");
  });

  it("mergeStyles overrides base keys", () => {
    expect(mergeStyles({ color: "red" }, { color: "blue", "font-size": "12px" })).toEqual({
      color: "blue",
      "font-size": "12px",
    });
  });

  it("stringifyInlineStyle skips empty values", () => {
    expect(stringifyInlineStyle({ color: "red", margin: "" })).toBe("color: red");
  });
});
