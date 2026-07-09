/**
 * @fileoverview Responsive simülatör tipleri
 * @module simulator/types
 */
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";

export type SimulatorOrientation = "portrait" | "landscape";

export type SimulatorZoomMode = "fit" | 0.75 | 1 | 1.25;

export type DeviceCategory =
  | "android-phone"
  | "apple-phone"
  | "android-tablet"
  | "apple-tablet"
  | "web";

export type FrameSkin =
  | "iphone-dynamic-island"
  | "iphone-notch"
  | "iphone-se"
  | "android-punch"
  | "android-bezel"
  | "ipad"
  | "galaxy-tab"
  | "browser-desktop";

export type BrowserChromeKind =
  | "safari-ios"
  | "chrome-android"
  | "browser-desktop"
  | "none";

export interface ViewportSize {
  readonly width: number;
  readonly height: number;
  readonly dpr?: number;
}

export interface SimulatorDevice {
  readonly id: string;
  readonly label: string;
  readonly category: DeviceCategory;
  readonly viewport: {
    readonly portrait: ViewportSize;
    readonly landscape: ViewportSize;
  };
  readonly frameSkin: FrameSkin;
  readonly browserChrome: BrowserChromeKind;
  readonly canvasPreset: CanvasViewportPreset;
  readonly meta?: {
    readonly badge?: "new" | "pro";
  };
}

export interface SimulatorState {
  readonly deviceId: string;
  readonly orientation: SimulatorOrientation;
  readonly zoom: SimulatorZoomMode;
  readonly pageId: string;
  readonly panelOpen: boolean;
}

export const DEVICE_CATEGORY_LABELS: Readonly<Record<DeviceCategory, string>> = {
  "android-phone": "Android Telefonlar",
  "apple-phone": "Apple Telefonlar",
  "android-tablet": "Android Tabletler",
  "apple-tablet": "Apple Tabletler",
  web: "Web",
};

export function getDeviceViewport(
  device: SimulatorDevice,
  orientation: SimulatorOrientation,
): ViewportSize {
  return orientation === "portrait"
    ? device.viewport.portrait
    : device.viewport.landscape;
}

export function isWebDevice(device: SimulatorDevice): boolean {
  return device.category === "web";
}
