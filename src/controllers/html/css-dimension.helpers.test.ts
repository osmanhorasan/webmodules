import { describe, expect, it } from "vitest";
import {
  formatCssDimension,
  isCssTokenValue,
  parseCssDimension,
} from "./css-dimension.helpers";

describe("css-dimension.helpers", () => {
  it("parseCssDimension reads px values", () => {
    expect(parseCssDimension("16px")).toEqual({
      value: "16",
      unit: "px",
      keyword: false,
      isToken: false,
    });
  });

  it("parseCssDimension reads percent and rem", () => {
    expect(parseCssDimension("100%").unit).toBe("%");
    expect(parseCssDimension("1.5rem").value).toBe("1.5");
  });

  it("parseCssDimension reads keywords", () => {
    expect(parseCssDimension("auto", { keywords: ["auto"] })).toEqual({
      value: "",
      unit: "auto",
      keyword: true,
      isToken: false,
    });
  });

  it("parseCssDimension reads css var tokens", () => {
    const parsed = parseCssDimension("var(--space-md)");
    expect(parsed.isToken).toBe(true);
    expect(parsed.unit).toBe("token");
    expect(isCssTokenValue("var(--color-primary)")).toBe(true);
  });

  it("parseCssDimension supports unitless line-height", () => {
    expect(parseCssDimension("1.5", { allowUnitless: true })).toEqual({
      value: "1.5",
      unit: "",
      keyword: false,
      isToken: false,
    });
  });

  it("formatCssDimension merges value and unit", () => {
    expect(formatCssDimension("16", "px")).toBe("16px");
    expect(formatCssDimension("", "auto")).toBe("auto");
    expect(formatCssDimension("var(--space-md)", "token")).toBe("var(--space-md)");
  });
});
