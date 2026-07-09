/**
 * @fileoverview Simülatör cihaz çerçevesi ve tarayıcı chrome DOM
 * @module simulator/device-frame
 */
import type { SimulatorDevice, SimulatorOrientation } from "./simulator.types";
import { isWebDevice } from "./simulator.types";

export interface DeviceFrameMount {
  readonly root: HTMLElement;
  readonly viewportSlot: HTMLElement;
  readonly urlElement: HTMLElement | null;
}

const STATUS_ICONS = `
  <svg viewBox="0 0 16 10" class="wm-simulator-status-icon" aria-hidden="true"><path d="M1 8V6M4 8V4M7 8V2M10 8V5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
  <svg viewBox="0 0 18 10" class="wm-simulator-status-icon" aria-hidden="true"><rect x="1" y="2" width="13" height="6" rx="1.5" stroke="currentColor" stroke-width="1.1" fill="none"/><path d="M15 4.5h1.5a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H15" stroke="currentColor" stroke-width="1.1" fill="none"/></svg>
`;

function buildStatusBar(landscape: boolean): string {
  return `
    <div class="wm-simulator-status-bar${landscape ? " is-landscape" : ""}">
      <span class="wm-simulator-status-time">9:41</span>
      <span class="wm-simulator-status-icons" aria-hidden="true">${STATUS_ICONS}</span>
    </div>
  `;
}

function buildSafariChrome(pageUrl: string, landscape: boolean): string {
  if (landscape) {
    return `
      <div class="wm-simulator-browser-chrome is-safari is-landscape">
        ${buildStatusBar(true)}
      </div>
    `;
  }
  return `
    <div class="wm-simulator-browser-chrome is-safari">
      <div class="wm-simulator-safari-toolbar">
        <div class="wm-simulator-safari-address">
          <svg viewBox="0 0 16 16" class="wm-simulator-safari-lock" aria-hidden="true"><path d="M5 7V5a3 3 0 1 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="4" y="7" width="8" height="6" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
          <span class="wm-simulator-browser-url">${pageUrl}</span>
        </div>
        <button type="button" class="wm-simulator-safari-refresh" aria-label="Yenile" disabled>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 2.5V5M12.5 2.5H10" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/><path d="M12.5 5a4.5 4.5 0 1 0 .9 2.7" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="wm-simulator-safari-nav">
        <span aria-hidden="true">‹</span>
        <span aria-hidden="true">›</span>
        <span aria-hidden="true">⬆</span>
        <span aria-hidden="true">☐</span>
        <span aria-hidden="true">☰</span>
      </div>
    </div>
  `;
}

function buildChromeAndroidHeader(pageUrl: string): string {
  return `
    <div class="wm-simulator-browser-chrome is-chrome-android">
      <div class="wm-simulator-chrome-omnibox">
        <svg viewBox="0 0 16 16" class="wm-simulator-chrome-lock" aria-hidden="true"><path d="M5 7V5a3 3 0 1 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="4" y="7" width="8" height="6" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
        <span class="wm-simulator-browser-url">${pageUrl}</span>
      </div>
    </div>
  `;
}

function buildDesktopBrowserChrome(pageUrl: string): string {
  return `
    <div class="wm-simulator-browser-chrome is-desktop">
      <div class="wm-simulator-desktop-toolbar">
        <div class="wm-simulator-desktop-traffic"><span></span><span></span><span></span></div>
        <div class="wm-simulator-desktop-tabs">
          <div class="wm-simulator-desktop-tab is-active">
            <span class="wm-simulator-desktop-favicon"></span>
            <span>Önizleme</span>
          </div>
        </div>
      </div>
      <div class="wm-simulator-desktop-address-row">
        <div class="wm-simulator-desktop-address">
          <svg viewBox="0 0 16 16" class="wm-simulator-chrome-lock" aria-hidden="true"><path d="M5 7V5a3 3 0 1 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="4" y="7" width="8" height="6" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
          <span class="wm-simulator-browser-url">${pageUrl}</span>
        </div>
      </div>
    </div>
  `;
}

function buildTopChrome(
  device: SimulatorDevice,
  orientation: SimulatorOrientation,
  pageUrl: string,
): string {
  const landscape = orientation === "landscape";
  const skin = device.frameSkin;

  if (skin === "iphone-dynamic-island" && !landscape) {
    return `
      <div class="wm-simulator-device-top is-dynamic-island">
        <div class="wm-simulator-dynamic-island"></div>
        ${buildStatusBar(false)}
      </div>
    `;
  }

  if (skin === "iphone-notch" && !landscape) {
    return `
      <div class="wm-simulator-device-top is-notch">
        <div class="wm-simulator-notch"></div>
        ${buildStatusBar(false)}
      </div>
    `;
  }

  if (skin === "iphone-se" && !landscape) {
    return `
      <div class="wm-simulator-device-top is-se">
        ${buildStatusBar(false)}
      </div>
    `;
  }

  if (skin === "android-punch" || skin === "android-bezel") {
    return `
      <div class="wm-simulator-device-top is-android${landscape ? " is-landscape" : ""}">
        ${landscape ? "" : '<span class="wm-simulator-android-punch"></span>'}
        ${buildStatusBar(landscape)}
      </div>
    `;
  }

  if (skin === "ipad" || skin === "galaxy-tab") {
    return `
      <div class="wm-simulator-device-top is-tablet${landscape ? " is-landscape" : ""}">
        <span class="wm-simulator-tablet-camera"></span>
      </div>
    `;
  }

  if (skin === "browser-desktop") {
    return buildDesktopBrowserChrome(pageUrl);
  }

  return buildStatusBar(landscape);
}

function buildBottomChrome(
  device: SimulatorDevice,
  orientation: SimulatorOrientation,
  pageUrl: string,
): string {
  if (isWebDevice(device)) return "";

  if (device.browserChrome === "safari-ios") {
    if (orientation === "landscape") return "";
    return `
      <div class="wm-simulator-device-bottom is-safari">
        ${buildSafariChrome(pageUrl, false)}
        <span class="wm-simulator-home-indicator"></span>
      </div>
    `;
  }

  if (device.browserChrome === "chrome-android") {
    return `
      <div class="wm-simulator-device-bottom is-android-chrome">
        <div class="wm-simulator-android-nav" aria-hidden="true">
          <span>◁</span><span>○</span><span>□</span>
        </div>
      </div>
    `;
  }

  if (device.frameSkin === "iphone-se" && orientation === "portrait") {
    return `
      <div class="wm-simulator-device-bottom is-se">
        <span class="wm-simulator-home-button"></span>
      </div>
    `;
  }

  return "";
}

export function formatSimulatorPageUrl(route: string | undefined): string {
  const raw = String(route ?? "/").trim() || "/";
  if (raw.startsWith("http")) return raw;
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return `preview.local${path}`;
}

export function buildDeviceFrame(
  doc: Document,
  device: SimulatorDevice,
  orientation: SimulatorOrientation,
  pageUrl: string,
): DeviceFrameMount {
  const root = doc.createElement("div");
  root.className = "wm-simulator-device-mount";
  root.dataset.deviceId = device.id;
  root.dataset.skin = device.frameSkin;
  root.dataset.orientation = orientation;

  if (isWebDevice(device)) {
    root.classList.add("is-web");
    root.innerHTML = `
      ${buildDesktopBrowserChrome(pageUrl)}
      <div class="wm-simulator-viewport-slot is-web"></div>
    `;
    const viewportSlot = root.querySelector(".wm-simulator-viewport-slot") as HTMLElement;
    const urlElement = root.querySelector(".wm-simulator-browser-url");
    return {
      root,
      viewportSlot,
      urlElement: urlElement instanceof HTMLElement ? urlElement : null,
    };
  }

  const bezel = doc.createElement("div");
  bezel.className = "wm-simulator-device-bezel";
  bezel.dataset.skin = device.frameSkin;
  bezel.dataset.orientation = orientation;

  const topHtml = buildTopChrome(device, orientation, pageUrl);
  const needsChromeHeader =
    device.browserChrome === "chrome-android" && device.category.includes("phone");
  const bottomHtml = buildBottomChrome(device, orientation, pageUrl);

  bezel.innerHTML = `
    <div class="wm-simulator-device-screen">
      ${topHtml}
      ${needsChromeHeader ? buildChromeAndroidHeader(pageUrl) : ""}
      <div class="wm-simulator-viewport-slot"></div>
      ${bottomHtml}
    </div>
  `;

  root.appendChild(bezel);

  const viewportSlot = bezel.querySelector(".wm-simulator-viewport-slot") as HTMLElement;
  const urlElement = bezel.querySelector(".wm-simulator-browser-url");

  return {
    root,
    viewportSlot,
    urlElement: urlElement instanceof HTMLElement ? urlElement : null,
  };
}
