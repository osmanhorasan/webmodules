/**
 * @fileoverview Simülatör ölçekleme testleri
 */
import { describe, expect, it } from "vitest";
import {
  computeFitScale,
  computeShellTransform,
} from "./simulator-scale.controller";

describe("simulator-scale", () => {
  it("returns ~1 when stage can contain the frame at 100%", () => {
    expect(computeFitScale(1200, 900, 390, 844, 1)).toBeCloseTo(1, 2);
    expect(computeShellTransform(1200, 900, 390, 844, 1)).toBe("");
  });

  it("scales down to fit when frame exceeds stage", () => {
    const scale = computeFitScale(400, 500, 390, 844, "fit");
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThan(0.4);
    const transform = computeShellTransform(400, 500, 390, 844, "fit");
    expect(transform).toBe(`scale(${scale})`);
  });

  it("applies zoom multiplier on top of fit scale", () => {
    const fit = computeFitScale(400, 500, 390, 844, "fit");
    const zoomed = computeFitScale(400, 500, 390, 844, 0.75);
    expect(zoomed).toBeLessThan(fit);
    expect(zoomed).toBeCloseTo(fit * 0.75, 5);
  });

  it("accounts for tall phone chrome exceeding short stages", () => {
    // 852 viewport + ~120 chrome/bezel ≈ 980; stage 700 → scale < 1
    const scale = computeFitScale(900, 700, 410, 980, "fit");
    expect(scale).toBeLessThan(0.75);
    expect(scale * 980).toBeLessThanOrEqual(700 - 24 + 0.5);
  });
});
