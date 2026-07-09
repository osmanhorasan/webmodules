import { describe, expect, it } from "vitest";
import { SIMULATOR_IFRAME_CSS } from "./simulator-runtime.controller";

describe("SIMULATOR_IFRAME_CSS", () => {
  it("includes layout reset so preview matches canvas containment", () => {
    expect(SIMULATOR_IFRAME_CSS).toContain("box-sizing: border-box");
    expect(SIMULATOR_IFRAME_CSS).toContain("overflow-x: hidden");
    expect(SIMULATOR_IFRAME_CSS).toContain("max-width: 100%");
    expect(SIMULATOR_IFRAME_CSS).toContain("min-width: 0");
  });
});
