/**
 * @fileoverview Responsive simülatör cihaz kataloğu
 * @module simulator/device-catalog
 */
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import type {
  BrowserChromeKind,
  DeviceCategory,
  FrameSkin,
  SimulatorDevice,
  ViewportSize,
} from "./simulator.types";

function vp(width: number, height: number, dpr = 3): ViewportSize {
  return { width, height, dpr };
}

function mkDevice(
  id: string,
  label: string,
  category: DeviceCategory,
  portrait: ViewportSize,
  frameSkin: FrameSkin,
  browserChrome: BrowserChromeKind,
  canvasPreset: CanvasViewportPreset,
  meta?: SimulatorDevice["meta"],
): SimulatorDevice {
  return {
    id,
    label,
    category,
    viewport: {
      portrait,
      landscape: vp(portrait.height, portrait.width, portrait.dpr),
    },
    frameSkin,
    browserChrome,
    canvasPreset,
    meta,
  };
}

const ANDROID_PHONES: readonly SimulatorDevice[] = [
  mkDevice("galaxy-s20", "Galaxy S20", "android-phone", vp(360, 800, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("galaxy-s21", "Galaxy S21", "android-phone", vp(360, 800, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("galaxy-s23", "Galaxy S23", "android-phone", vp(360, 780, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("galaxy-s24", "Galaxy S24", "android-phone", vp(360, 780, 3), "android-punch", "chrome-android", "mobile", { badge: "new" }),
  mkDevice("galaxy-note-20", "Galaxy Note 20", "android-phone", vp(412, 915, 3), "android-bezel", "chrome-android", "mobile"),
  mkDevice("pixel-6", "Pixel 6", "android-phone", vp(412, 915, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("pixel-7", "Pixel 7", "android-phone", vp(412, 915, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("pixel-8", "Pixel 8", "android-phone", vp(412, 915, 3), "android-punch", "chrome-android", "mobile", { badge: "new" }),
  mkDevice("xiaomi-mi-11", "Xiaomi Mi 11", "android-phone", vp(393, 851, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("oneplus-9", "OnePlus 9", "android-phone", vp(412, 919, 3), "android-punch", "chrome-android", "mobile"),
  mkDevice("huawei-p30", "Huawei P30", "android-phone", vp(360, 780, 3), "android-bezel", "chrome-android", "mobile"),
  mkDevice("galaxy-a52", "Galaxy A52", "android-phone", vp(412, 915, 2), "android-punch", "chrome-android", "mobile"),
  mkDevice("nokia-g20", "Nokia G20", "android-phone", vp(360, 800, 2), "android-bezel", "chrome-android", "mobile"),
  mkDevice("moto-g-power", "Moto G Power", "android-phone", vp(412, 823, 2), "android-bezel", "chrome-android", "mobile"),
];

const APPLE_PHONES: readonly SimulatorDevice[] = [
  mkDevice("iphone-se", "iPhone SE", "apple-phone", vp(375, 667, 2), "iphone-se", "safari-ios", "mobile"),
  mkDevice("iphone-8", "iPhone 8", "apple-phone", vp(375, 667, 2), "iphone-se", "safari-ios", "mobile"),
  mkDevice("iphone-12", "iPhone 12", "apple-phone", vp(390, 844, 3), "iphone-notch", "safari-ios", "mobile"),
  mkDevice("iphone-12-pro-max", "iPhone 12 Pro Max", "apple-phone", vp(428, 926, 3), "iphone-notch", "safari-ios", "mobile"),
  mkDevice("iphone-11", "iPhone 11", "apple-phone", vp(414, 896, 2), "iphone-notch", "safari-ios", "mobile"),
  mkDevice("iphone-xr", "iPhone XR", "apple-phone", vp(414, 896, 2), "iphone-notch", "safari-ios", "mobile"),
  mkDevice("iphone-13", "iPhone 13", "apple-phone", vp(390, 844, 3), "iphone-notch", "safari-ios", "mobile"),
  mkDevice("iphone-13-pro", "iPhone 13 PRO", "apple-phone", vp(390, 844, 3), "iphone-notch", "safari-ios", "mobile", { badge: "pro" }),
  mkDevice("iphone-13-pro-max", "iPhone 13 Pro Max", "apple-phone", vp(428, 926, 3), "iphone-notch", "safari-ios", "mobile"),
  mkDevice("iphone-14", "iPhone 14", "apple-phone", vp(390, 844, 3), "iphone-dynamic-island", "safari-ios", "mobile"),
  mkDevice("iphone-14-pro", "iPhone 14 PRO", "apple-phone", vp(393, 852, 3), "iphone-dynamic-island", "safari-ios", "mobile", { badge: "pro" }),
  mkDevice("iphone-14-pro-max", "iPhone 14 Pro Max", "apple-phone", vp(430, 932, 3), "iphone-dynamic-island", "safari-ios", "mobile"),
  mkDevice("iphone-15", "iPhone 15", "apple-phone", vp(393, 852, 3), "iphone-dynamic-island", "safari-ios", "mobile", { badge: "new" }),
  mkDevice("iphone-15-pro-max", "iPhone 15 Pro Max", "apple-phone", vp(430, 932, 3), "iphone-dynamic-island", "safari-ios", "mobile", { badge: "new" }),
];

const APPLE_TABLETS: readonly SimulatorDevice[] = [
  mkDevice("ipad-mini", "iPad Mini", "apple-tablet", vp(744, 1133, 2), "ipad", "none", "tablet"),
  mkDevice("ipad-air", "iPad Air", "apple-tablet", vp(820, 1180, 2), "ipad", "none", "tablet"),
  mkDevice("ipad-pro-11", "iPad Pro 11", "apple-tablet", vp(834, 1194, 2), "ipad", "none", "tablet"),
  mkDevice("ipad-pro-129", "iPad Pro 12.9", "apple-tablet", vp(1024, 1366, 2), "ipad", "none", "tablet", { badge: "pro" }),
];

const ANDROID_TABLETS: readonly SimulatorDevice[] = [
  mkDevice("galaxy-tab-s7", "Galaxy Tab S7", "android-tablet", vp(800, 1280, 2), "galaxy-tab", "chrome-android", "tablet"),
  mkDevice("galaxy-tab-s8", "Galaxy Tab S8", "android-tablet", vp(753, 1205, 2), "galaxy-tab", "chrome-android", "tablet", { badge: "new" }),
  mkDevice("pixel-tablet", "Pixel Tablet", "android-tablet", vp(960, 1280, 2), "galaxy-tab", "chrome-android", "tablet"),
];

const WEB_DEVICE: SimulatorDevice = {
  id: "web-desktop",
  label: "Web",
  category: "web",
  viewport: {
    portrait: vp(0, 0),
    landscape: vp(0, 0),
  },
  frameSkin: "browser-desktop",
  browserChrome: "browser-desktop",
  canvasPreset: "full",
};

export const SIMULATOR_DEVICES: readonly SimulatorDevice[] = [
  ...ANDROID_PHONES,
  ...APPLE_PHONES,
  ...APPLE_TABLETS,
  ...ANDROID_TABLETS,
  WEB_DEVICE,
];

export const SIMULATOR_DEVICE_BY_ID: Readonly<Map<string, SimulatorDevice>> = new Map(
  SIMULATOR_DEVICES.map((device) => [device.id, device]),
);

export const SIMULATOR_RECENT_STORAGE_KEY = "wm-simulator-recent" as const;

export const DEFAULT_SIMULATOR_DEVICE_ID = "iphone-14-pro" as const;

export function getSimulatorDevice(id: string): SimulatorDevice | undefined {
  return SIMULATOR_DEVICE_BY_ID.get(id);
}

export function resolveDeviceFromCanvasPreset(
  preset: CanvasViewportPreset,
): SimulatorDevice {
  if (preset === "mobile") {
    return getSimulatorDevice("iphone-14-pro") ?? SIMULATOR_DEVICES[0];
  }
  if (preset === "tablet") {
    return getSimulatorDevice("ipad-air") ?? SIMULATOR_DEVICES[0];
  }
  return WEB_DEVICE;
}

export function getDevicesByCategory(
  category: DeviceCategory,
): readonly SimulatorDevice[] {
  return SIMULATOR_DEVICES.filter((device) => device.category === category);
}

export const SIMULATOR_CATEGORIES: readonly DeviceCategory[] = [
  "android-phone",
  "apple-phone",
  "android-tablet",
  "apple-tablet",
  "web",
];
