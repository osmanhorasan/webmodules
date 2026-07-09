/**
 * @fileoverview Simülatör ölçekleme testleri
 */
import { describe, expect, it } from "vitest";
import { computeShellTransform } from "./simulator-scale.controller";

describe("simulator-scale", () => {
  it("returns empty transform when stage is too large at 100%", () => {
    expect(computeShellTransform(1200, 900, 390, 844, 1)).toBe("");
  });

  it("scales down to fit when frame exceeds stage", () => {
    const transform = computeShellTransform(400, 500, 390, 844, "fit");
    expect(transform).toMatch(/^scale\(/);
    const scale = Number(transform.replace("scale(", "").replace(")", ""));
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThan(0.4);
  });

  it("applies zoom multiplier on top of fit scale", () => {
    const fit = computeShellTransform(400, 500, 390, 844, "fit");
    const zoomed = computeShellTransform(400, 500, 390, 844, 0.75);
    if (!fit || !zoomed) {
      expect(zoomed).toBeTruthy();
      return;
    }
    const fitScale = Number(fit.replace("scale(", "").replace(")", ""));
    const zoomScale = Number(zoomed.replace("scale(", "").replace(")", ""));
    expect(zoomScale).toBeLessThan(fitScale);
  });
});
