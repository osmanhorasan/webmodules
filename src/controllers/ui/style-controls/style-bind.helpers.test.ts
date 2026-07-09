import { describe, expect, it } from "vitest";
import {
  parseGridTemplateColumns,
  stringifyGridTemplateColumns,
} from "./style-grid-builder.helpers";

describe("style-grid-builder.helpers", () => {
  it("parses and stringifies fr columns", () => {
    const cols = parseGridTemplateColumns("1fr 2fr");
    expect(cols).toEqual([
      { size: "1", unit: "fr" },
      { size: "2", unit: "fr" },
    ]);
    expect(stringifyGridTemplateColumns(cols)).toBe("1fr 2fr");
  });

  it("parses px and auto", () => {
    const cols = parseGridTemplateColumns("120px auto");
    expect(cols[0]).toEqual({ size: "120", unit: "px" });
    expect(cols[1]).toEqual({ size: "", unit: "auto" });
  });
});
