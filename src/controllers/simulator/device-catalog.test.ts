/**
 * @fileoverview Simülatör cihaz kataloğu testleri
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SIMULATOR_DEVICE_ID,
  SIMULATOR_DEVICES,
  getSimulatorDevice,
  resolveDeviceFromCanvasPreset,
} from "./device-catalog";

describe("device-catalog", () => {
  it("contains at least 35 devices", () => {
    expect(SIMULATOR_DEVICES.length).toBeGreaterThanOrEqual(35);
  });

  it("has unique device ids", () => {
    const ids = SIMULATOR_DEVICES.map((device) => device.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("swaps landscape dimensions from portrait", () => {
    const device = getSimulatorDevice(DEFAULT_SIMULATOR_DEVICE_ID);
    expect(device).toBeDefined();
    expect(device!.viewport.landscape.width).toBe(device!.viewport.portrait.height);
    expect(device!.viewport.landscape.height).toBe(device!.viewport.portrait.width);
  });

  it("maps canvas presets to default devices", () => {
    expect(resolveDeviceFromCanvasPreset("mobile").category).toBe("apple-phone");
    expect(resolveDeviceFromCanvasPreset("tablet").category).toBe("apple-tablet");
    expect(resolveDeviceFromCanvasPreset("full").id).toBe("web-desktop");
  });

  it("assigns positive viewport sizes for non-web devices", () => {
    for (const device of SIMULATOR_DEVICES) {
      if (device.id === "web-desktop") continue;
      expect(device.viewport.portrait.width).toBeGreaterThan(0);
      expect(device.viewport.portrait.height).toBeGreaterThan(0);
    }
  });
});
