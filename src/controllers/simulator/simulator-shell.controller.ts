/**
 * @fileoverview Responsive simülatör ana kabuk
 * @module simulator/shell
 */
import type { ID } from "../../modules/common/index";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import {
  DEFAULT_SIMULATOR_DEVICE_ID,
  getSimulatorDevice,
  resolveDeviceFromCanvasPreset,
} from "./device-catalog";
import { DevicePanelController, pushRecentDeviceId } from "./device-panel.controller";
import {
  buildDeviceFrame,
  formatSimulatorPageUrl,
} from "./device-frame.builder";
import type { SimulatorCloseHandle, SimulatorHost } from "./simulator-host.types";
import {
  createSimulatorIframe,
  getRenderViewport,
  renderPageInSimulator,
} from "./simulator-runtime.controller";
import { computeFitScale, ZOOM_OPTIONS } from "./simulator-scale.controller";
import type {
  SimulatorDevice,
  SimulatorOrientation,
  SimulatorZoomMode,
} from "./simulator.types";
import { getDeviceViewport, isWebDevice } from "./simulator.types";

const ICON_CLOSE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4 4 12" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`;
const ICON_DEVICES = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="12.25" r="0.55" fill="currentColor"/></svg>`;
const ICON_ROTATE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.25V1.75M5.25 3.25H3.75" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.75 3.25a5.75 5.75 0 1 1-.15 6.35" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="2.2 1.5"/></svg>`;
const ICON_REFRESH = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 2.5V5M12.5 2.5H10" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/><path d="M12.5 5a4.5 4.5 0 1 0 .9 2.7" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;

function getPageMeta(host: SimulatorHost, pageId: ID) {
  const page = host.getPages().find((entry) => entry.id === pageId);
  return {
    name: page?.name ?? "Sayfa",
    url: formatSimulatorPageUrl(page?.route),
  };
}

function createRailButton(
  doc: Document,
  className: string,
  title: string,
  icon: string,
): HTMLButtonElement {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = `wm-simulator-rail-btn ${className}`;
  btn.title = title;
  btn.setAttribute("aria-label", title);
  btn.innerHTML = icon;
  return btn;
}

export namespace SimulatorController {
  export function open(
    root: HTMLElement,
    host: SimulatorHost,
    initialPageId: ID,
    options?: { readonly strictIsolation?: boolean },
  ): SimulatorCloseHandle {
    const strictIsolation = Boolean(options?.strictIsolation);
    const doc = root.ownerDocument;
    const win = doc.defaultView ?? window;
    ensureWebmodulesStyles(doc);

    let activeDevice =
      resolveDeviceFromCanvasPreset(host.getCanvasViewport()) ??
      getSimulatorDevice(DEFAULT_SIMULATOR_DEVICE_ID)!;
    let activeOrientation: SimulatorOrientation = "portrait";
    let activeZoom: SimulatorZoomMode = "fit";
    let activePageId = initialPageId;
    let drawerOpen = false;
    let renderToken = 0;

    const overlay = doc.createElement("div");
    overlay.className = "wm-simulator-overlay wm-theme-scope";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Responsive simülatör");
    host.applyThemeToPreview(doc, overlay);

    const rail = doc.createElement("nav");
    rail.className = "wm-simulator-rail";
    rail.setAttribute("aria-label", "Önizleme araçları");

    const closeBtn = createRailButton(doc, "is-close", "Düzenlemeye dön (Esc)", ICON_CLOSE);
    const devicesBtn = createRailButton(doc, "is-devices", "Cihazlar", ICON_DEVICES);
    const rotateBtn = createRailButton(doc, "is-rotate", "Yatay görünüme geç (O)", ICON_ROTATE);
    const refreshBtn = createRailButton(doc, "is-refresh", "Yenile (R)", ICON_REFRESH);

    rail.append(closeBtn, devicesBtn, rotateBtn, refreshBtn);

    const main = doc.createElement("div");
    main.className = "wm-simulator-main";

    const stage = doc.createElement("div");
    stage.className = "wm-simulator-stage";

    const scaleShell = doc.createElement("div");
    scaleShell.className = "wm-simulator-scale-shell";

    const drawerBackdrop = doc.createElement("button");
    drawerBackdrop.type = "button";
    drawerBackdrop.className = "wm-simulator-drawer-backdrop";
    drawerBackdrop.setAttribute("aria-label", "Paneli kapat");
    drawerBackdrop.hidden = true;

    const drawer = doc.createElement("aside");
    drawer.className = "wm-simulator-drawer";
    drawer.hidden = true;
    drawer.setAttribute("aria-label", "Cihaz seçici");

    const drawerHeader = doc.createElement("div");
    drawerHeader.className = "wm-simulator-drawer-header";
    drawerHeader.innerHTML = `<span class="wm-simulator-drawer-title">Cihazlar</span>`;

    const drawerCloseBtn = doc.createElement("button");
    drawerCloseBtn.type = "button";
    drawerCloseBtn.className = "wm-simulator-drawer-close";
    drawerCloseBtn.setAttribute("aria-label", "Paneli kapat");
    drawerCloseBtn.innerHTML = ICON_CLOSE;
    drawerHeader.appendChild(drawerCloseBtn);

    const drawerControls = doc.createElement("div");
    drawerControls.className = "wm-simulator-drawer-controls";

    const pageField = doc.createElement("label");
    pageField.className = "wm-simulator-drawer-field";
    pageField.textContent = "Sayfa";
    const pageSelect = doc.createElement("select");
    pageSelect.className = "wm-simulator-page-select";
    pageSelect.setAttribute("aria-label", "Sayfa seç");
    pageField.appendChild(pageSelect);

    const zoomField = doc.createElement("div");
    zoomField.className = "wm-simulator-drawer-field is-zoom";
    const zoomLabel = doc.createElement("span");
    zoomLabel.textContent = "Yakınlaştırma";
    const zoomGroup = doc.createElement("div");
    zoomGroup.className = "wm-simulator-zoom-group";
    zoomGroup.setAttribute("role", "group");
    zoomGroup.setAttribute("aria-label", "Yakınlaştırma");
    const zoomButtons = new Map<SimulatorZoomMode, HTMLButtonElement>();
    zoomField.append(zoomLabel, zoomGroup);

    drawerControls.append(pageField, zoomField);

    const drawerBody = doc.createElement("div");
    drawerBody.className = "wm-simulator-drawer-body";

    drawer.append(drawerHeader, drawerControls, drawerBody);
    main.append(stage, drawerBackdrop, drawer);
    overlay.append(rail, main);

    let deviceMount = buildDeviceFrame(
      doc,
      activeDevice,
      activeOrientation,
      getPageMeta(host, activePageId).url,
    );
    let iframe = createSimulatorIframe(doc, { strictIsolation });
    deviceMount.viewportSlot.appendChild(iframe);
    scaleShell.appendChild(deviceMount.root);
    stage.appendChild(scaleShell);

    for (const option of ZOOM_OPTIONS) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "wm-simulator-zoom-btn";
      btn.textContent = option.label;
      btn.title = option.label;
      btn.addEventListener("click", () => setZoom(option.id));
      zoomGroup.appendChild(btn);
      zoomButtons.set(option.id, btn);
    }

    const populatePageSelect = () => {
      pageSelect.replaceChildren();
      for (const page of host.getPages()) {
        const option = doc.createElement("option");
        option.value = String(page.id);
        option.textContent = page.name;
        option.selected = page.id === activePageId;
        pageSelect.appendChild(option);
      }
    };

    const setDrawerOpen = (open: boolean) => {
      drawerOpen = open;
      drawer.hidden = !open;
      drawerBackdrop.hidden = !open;
      devicesBtn.classList.toggle("is-active", open);
      overlay.classList.toggle("is-drawer-open", open);
    };

    const applyLayout = () => {
      overlay.dataset.deviceId = activeDevice.id;
      overlay.dataset.orientation = activeOrientation;
      overlay.dataset.web = String(isWebDevice(activeDevice));

      const meta = getPageMeta(host, activePageId);
      if (deviceMount.urlElement) {
        deviceMount.urlElement.textContent = meta.url;
      }

      rotateBtn.hidden = isWebDevice(activeDevice);
      const isLandscape = activeOrientation === "landscape";
      rotateBtn.classList.toggle("is-landscape", isLandscape);
      const rotateLabel = isLandscape ? "Dikey görünüme geç (O)" : "Yatay görünüme geç (O)";
      rotateBtn.title = rotateLabel;
      rotateBtn.setAttribute("aria-label", rotateLabel);

      for (const [zoom, btn] of zoomButtons) {
        btn.classList.toggle("is-active", zoom === activeZoom);
      }

      if (isWebDevice(activeDevice)) {
        scaleShell.style.width = "100%";
        scaleShell.style.height = "100%";
        scaleShell.style.transform = "";
        scaleShell.style.marginRight = "";
        scaleShell.style.marginBottom = "";
        scaleShell.style.transformOrigin = "";
        deviceMount.root.style.width = "100%";
        deviceMount.root.style.height = "100%";
        deviceMount.viewportSlot.style.width = "";
        deviceMount.viewportSlot.style.height = "";
        deviceMount.viewportSlot.style.maxHeight = "";
        deviceMount.viewportSlot.style.flex = "";
        deviceMount.viewportSlot.style.minHeight = "0";
        iframe.style.width = "100%";
        iframe.style.height = "100%";
      } else {
        const size = getDeviceViewport(activeDevice, activeOrientation);
        scaleShell.style.transform = "";
        scaleShell.style.marginRight = "";
        scaleShell.style.marginBottom = "";
        scaleShell.style.width = "";
        scaleShell.style.height = "";
        scaleShell.style.transformOrigin = "top left";
        deviceMount.root.style.width = "";
        deviceMount.root.style.height = "";
        // Ekran alanı cihaz viewport'u; bezel padding dışarıda kalsın
        deviceMount.viewportSlot.style.width = `${size.width}px`;
        deviceMount.viewportSlot.style.height = `${size.height}px`;
        deviceMount.viewportSlot.style.maxHeight = `${size.height}px`;
        deviceMount.viewportSlot.style.flex = "0 0 auto";
        iframe.style.width = "100%";
        iframe.style.height = "100%";
      }

      host.setCanvasViewport?.(activeDevice.canvasPreset);
      panelMount.setActiveDevice(activeDevice.id);
    };

    const remountDeviceFrame = () => {
      iframe.remove();
      deviceMount.root.remove();

      deviceMount = buildDeviceFrame(
        doc,
        activeDevice,
        activeOrientation,
        getPageMeta(host, activePageId).url,
      );
      iframe = createSimulatorIframe(doc, { strictIsolation });
      deviceMount.viewportSlot.appendChild(iframe);
      scaleShell.appendChild(deviceMount.root);
    };

    const fitToStage = () => {
      if (isWebDevice(activeDevice)) {
        scaleShell.style.transform = "";
        scaleShell.style.marginRight = "";
        scaleShell.style.marginBottom = "";
        scaleShell.style.transformOrigin = "";
        return;
      }

      // Ölçüm için transform/margin sıfırla
      scaleShell.style.transform = "";
      scaleShell.style.marginRight = "0px";
      scaleShell.style.marginBottom = "0px";
      scaleShell.style.width = "";
      scaleShell.style.height = "";
      scaleShell.style.transformOrigin = "top left";

      const stageRect = stage.getBoundingClientRect();
      const frameWidth = Math.max(
        scaleShell.scrollWidth,
        scaleShell.offsetWidth,
        deviceMount.root.offsetWidth,
      );
      const frameHeight = Math.max(
        scaleShell.scrollHeight,
        scaleShell.offsetHeight,
        deviceMount.root.offsetHeight,
      );
      if (!stageRect.width || !stageRect.height || !frameWidth || !frameHeight) {
        return;
      }

      const scale = computeFitScale(
        stageRect.width,
        stageRect.height,
        frameWidth,
        frameHeight,
        activeZoom,
      );

      // Layout kutusu ölçeklenmiş boyut kadar yer kaplasın (transform tek başına yer kaplamaz)
      scaleShell.style.width = `${frameWidth}px`;
      scaleShell.style.height = `${frameHeight}px`;
      scaleShell.style.transformOrigin = "top left";
      scaleShell.style.transform =
        Math.abs(scale - 1) < 0.01 ? "" : `scale(${scale})`;
      scaleShell.style.marginRight = `${frameWidth * (scale - 1)}px`;
      scaleShell.style.marginBottom = `${frameHeight * (scale - 1)}px`;
    };

    const renderPreview = async () => {
      const token = ++renderToken;
      const { width, height } = getRenderViewport(activeDevice, activeOrientation);
      await renderPageInSimulator(
        iframe,
        host,
        activePageId,
        activeDevice,
        width,
        height,
      );
      if (token !== renderToken) return;
      win.requestAnimationFrame(() => fitToStage());
    };

    const setDevice = async (device: SimulatorDevice) => {
      if (device.id === activeDevice.id) return;
      activeDevice = device;
      if (isWebDevice(device)) activeOrientation = "portrait";
      pushRecentDeviceId(device.id);
      panelMount.refreshRecent();
      remountDeviceFrame();
      applyLayout();
      await renderPreview();
    };

    const setOrientation = async (orientation: SimulatorOrientation) => {
      if (orientation === activeOrientation || isWebDevice(activeDevice)) return;
      activeOrientation = orientation;
      remountDeviceFrame();
      applyLayout();
      await renderPreview();
    };

    const toggleOrientation = () => {
      void setOrientation(activeOrientation === "portrait" ? "landscape" : "portrait");
    };

    const setZoom = (zoom: SimulatorZoomMode) => {
      activeZoom = zoom;
      applyLayout();
      fitToStage();
    };

    const panelMount = DevicePanelController.mount({
      container: drawerBody,
      activeDeviceId: activeDevice.id,
      onSelect: (device) => {
        void setDevice(device);
      },
    });

    const close = () => {
      overlay.remove();
      doc.removeEventListener("keydown", onKeyDown);
      win.removeEventListener("resize", onResize);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (drawerOpen) {
          setDrawerOpen(false);
          return;
        }
        close();
        return;
      }
      if (event.key === "r" || event.key === "R") {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        void renderPreview();
        return;
      }
      if (event.key === "o" || event.key === "O") {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        toggleOrientation();
      }
    };

    const onResize = () => fitToStage();

    pageSelect.addEventListener("change", () => {
      activePageId = pageSelect.value as ID;
      applyLayout();
      void renderPreview();
    });

    devicesBtn.addEventListener("click", () => setDrawerOpen(!drawerOpen));
    drawerCloseBtn.addEventListener("click", () => setDrawerOpen(false));
    drawerBackdrop.addEventListener("click", () => setDrawerOpen(false));
    rotateBtn.addEventListener("click", toggleOrientation);
    refreshBtn.addEventListener("click", () => void renderPreview());
    closeBtn.addEventListener("click", close);

    root.appendChild(overlay);
    doc.addEventListener("keydown", onKeyDown);

    populatePageSelect();
    applyLayout();
    pushRecentDeviceId(activeDevice.id);
    panelMount.refreshRecent();
    void renderPreview();

    win.requestAnimationFrame(() => {
      fitToStage();
      win.addEventListener("resize", onResize);
      closeBtn.focus();
    });

    return { close };
  }
}
