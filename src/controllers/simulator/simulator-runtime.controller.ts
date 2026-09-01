/**
 * @fileoverview Simülatör iframe render pipeline
 * @module simulator/runtime
 */
import type { ID } from "../../modules/common/index";
import JsonConverter from "../common/bundle";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";
import { applyEffectiveStylesToContainer } from "../html/responsive-style-canvas.helpers";
import { stripEditorChromeFromDom } from "../editor/element-clone.helpers";
import type { SimulatorHost } from "./simulator-host.types";
import type { SimulatorDevice } from "./simulator.types";
import { getDeviceViewport, isWebDevice } from "./simulator.types";

export const SIMULATOR_IFRAME_CSS = `
*,
*::before,
*::after {
  box-sizing: border-box;
}
html {
  height: 100%;
}
html,
.wm-simulator-iframe-body {
  margin: 0;
  padding: 0;
  width: 100%;
  max-width: 100%;
  height: 100%;
  min-height: 100%;
  background: var(--wm-color-bg, #fff);
  overflow-x: hidden;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.wm-simulator-viewport {
  width: 100%;
  max-width: 100%;
  min-height: 100%;
  box-sizing: border-box;
  overflow-x: hidden;
  container-type: inline-size;
  container-name: wm-canvas-viewport;
  background: var(--wm-color-bg, #fff);
  color: var(--wm-color-text, #111);
  font-family: var(--wm-font-body, var(--font-fontFamily, system-ui, sans-serif));
}
.wm-simulator-viewport img,
.wm-simulator-viewport video,
.wm-simulator-viewport canvas,
.wm-simulator-viewport svg {
  max-width: 100%;
  height: auto;
}
.wm-simulator-viewport .wm-row,
.wm-simulator-viewport .wm-col {
  max-width: 100%;
  min-width: 0;
}
/*
 * Block'lara max-width:100% verme: width:100%/fill-available + yatay margin
 * ile kutu parent'ı aşar (margin max-width dışında kalır).
 * Block'lar width:auto ile margin'i zaten hesaba katar.
 */
.wm-simulator-viewport :where(div, section, article, main, header, footer, nav, aside, ul, ol, li, p, h1, h2, h3, h4, h5, h6) {
  min-width: 0;
}
.wm-simulator-viewport :where([style*="display:flex"], [style*="display: flex"], [style*="display:grid"], [style*="display: grid"]) {
  min-width: 0;
}
.wm-simulator-viewport :where([style*="display:flex"], [style*="display: flex"], [style*="display:grid"], [style*="display: grid"]) > * {
  min-width: 0;
}
.wm-simulator-viewport .wm-element-selected,
.wm-simulator-viewport .wm-resize-handle,
.wm-simulator-viewport .wm-canvas-drop-indicator {
  display: none !important;
}
.wm-simulator-viewport .wm-editor-block,
.wm-simulator-viewport .wm-editor-block:hover {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
`;

function ensureIframeDocument(
  iframe: HTMLIFrameElement,
  viewportWidth: number,
): Document | null {
  const doc = iframe.contentDocument;
  if (!doc) return null;

  if (!doc.documentElement?.querySelector("meta[name=viewport]")) {
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>`);
    doc.close();
  }

  let viewportMeta = doc.querySelector('meta[name="viewport"]');
  if (!viewportMeta) {
    viewportMeta = doc.createElement("meta");
    viewportMeta.setAttribute("name", "viewport");
    doc.head.appendChild(viewportMeta);
  }
  viewportMeta.setAttribute(
    "content",
    viewportWidth > 0
      ? `width=${viewportWidth}, initial-scale=1`
      : "width=device-width, initial-scale=1",
  );

  let baseStyle = doc.getElementById("wm-simulator-iframe-base");
  if (!baseStyle) {
    baseStyle = doc.createElement("style");
    baseStyle.id = "wm-simulator-iframe-base";
    doc.head.appendChild(baseStyle);
  }
  baseStyle.textContent = SIMULATOR_IFRAME_CSS;

  return doc;
}

export async function renderPageInSimulator(
  iframe: HTMLIFrameElement,
  host: SimulatorHost,
  pageId: ID,
  device: SimulatorDevice,
  viewportWidth: number,
  viewportHeight: number,
): Promise<void> {
  const doc = ensureIframeDocument(iframe, isWebDevice(device) ? 0 : viewportWidth);
  if (!doc?.body) return;

  doc.body.replaceChildren();
  doc.body.className = "wm-simulator-iframe-body wm-theme-scope";

  const viewport = doc.createElement("div");
  viewport.className = "wm-simulator-viewport wm-theme-scope";
  const resolvedMinHeight = isWebDevice(device)
    ? Math.max(viewportHeight, iframe.clientHeight || 0)
    : viewportHeight;
  if (resolvedMinHeight > 0) {
    viewport.style.minHeight = `${resolvedMinHeight}px`;
  }
  doc.body.appendChild(viewport);

  const pageContent = await host.resolvePreviewPageContent(pageId);
  JsonConverter.renderAll(pageContent, viewport);
  stripEditorChromeFromDom(viewport);

  applyEffectiveStylesToContainer(viewport, pageContent, device.canvasPreset);

  StylesheetRuntimeController.applyRuntimeStyles(doc, host.getProject(), {
    pageId,
    pageContent,
    useCanvasViewportQueries: true,
  });

  ScriptRuntimeController.applyRuntimeScripts(doc, host.getProject(), {
    pageId,
    pageContent,
  });

  // Model resolve sonrası kalan bağlar (ör. component dataSource) için DOM bind
  await host.applyPreviewBindings(doc, pageId, viewport);
  stripEditorChromeFromDom(viewport);

  host.applyThemeToPreview(doc, doc.body);
  host.applyThemeToPreview(doc, viewport);

  const themeCss = host.getThemeCss();
  if (themeCss) {
    let themeStyle = doc.getElementById("wm-simulator-theme");
    if (!themeStyle) {
      themeStyle = doc.createElement("style");
      themeStyle.id = "wm-simulator-theme";
      doc.head.appendChild(themeStyle);
    }
    themeStyle.textContent = themeCss.replace(
      /:root/g,
      ".wm-simulator-iframe-body, .wm-simulator-viewport, .wm-theme-scope",
    );
  }
}

import {
  resolveSimulatorSandboxTokens,
} from "./simulator-sandbox.helpers";

export function createSimulatorIframe(
  doc: Document,
  options?: { readonly strictIsolation?: boolean },
): HTMLIFrameElement {
  const iframe = doc.createElement("iframe");
  iframe.className = "wm-simulator-iframe";
  iframe.setAttribute("title", "Sayfa önizleme");
  iframe.setAttribute(
    "sandbox",
    resolveSimulatorSandboxTokens(Boolean(options?.strictIsolation)),
  );
  iframe.setAttribute("referrerpolicy", "no-referrer");
  iframe.setAttribute("loading", "eager");
  return iframe;
}

export function getRenderViewport(
  device: SimulatorDevice,
  orientation: "portrait" | "landscape",
): { width: number; height: number } {
  if (isWebDevice(device)) {
    return { width: 0, height: 0 };
  }
  const size = getDeviceViewport(device, orientation);
  return { width: size.width, height: size.height };
}
