import { describe, expect, it } from "vitest";
import { SIMULATOR_IFRAME_CSS } from "./simulator-runtime.controller";

describe("SIMULATOR_IFRAME_CSS", () => {
  it("includes layout reset so preview matches canvas containment", () => {
    expect(SIMULATOR_IFRAME_CSS).toContain("box-sizing: border-box");
    expect(SIMULATOR_IFRAME_CSS).toContain("overflow-x: hidden");
    expect(SIMULATOR_IFRAME_CSS).toContain("min-width: 0");
  });

  it("fills iframe height so page background covers the viewport", () => {
    expect(SIMULATOR_IFRAME_CSS).toContain("height: 100%");
    expect(SIMULATOR_IFRAME_CSS).toContain("min-height: 100%");
  });

  it("does not force max-width:100% on block tags (margin + width overflow)", () => {
    expect(SIMULATOR_IFRAME_CSS).not.toMatch(
      /:where\(div, section[\s\S]*?\)\s*\{\s*max-width:\s*100%/,
    );
  });
});
