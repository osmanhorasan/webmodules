import { describe, expect, it } from "vitest";
import {
  compareSemVer,
  parseSemVer,
  satisfiesSemVerRange,
} from "./extension-semver.helpers";

describe("extension-semver", () => {
  it("parses and compares", () => {
    const a = parseSemVer("1.2.3")!;
    const b = parseSemVer("1.3.0")!;
    expect(compareSemVer(a, b)).toBeLessThan(0);
  });

  it("satisfies caret and exact ranges", () => {
    expect(satisfiesSemVerRange("2.1.0", "^2.0.0")).toBe(true);
    expect(satisfiesSemVerRange("3.0.0", "^2.0.0")).toBe(false);
    expect(satisfiesSemVerRange("1.2.3", "1.2.3")).toBe(true);
    expect(satisfiesSemVerRange("2.0.0", ">=1.9.0")).toBe(true);
  });
});
