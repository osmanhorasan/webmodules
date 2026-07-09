/**
 * @fileoverview Responsive simülatör modülü
 * @module simulator
 */
export { SimulatorController } from "./simulator-shell.controller";
export type { SimulatorCloseHandle, SimulatorHost, SimulatorPageMeta } from "./simulator-host.types";
export type {
  SimulatorDevice,
  SimulatorOrientation,
  SimulatorZoomMode,
  DeviceCategory,
} from "./simulator.types";
export {
  SIMULATOR_DEVICES,
  getSimulatorDevice,
  resolveDeviceFromCanvasPreset,
} from "./device-catalog";
