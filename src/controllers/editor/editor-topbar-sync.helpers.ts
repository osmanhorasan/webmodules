/**
 * @fileoverview TopBar host DOM ve panel senkron event kataloğu
 * @module editor/topbar-sync
 */
import type { ID } from "../../modules/common/index";
import type { EventType } from "../../modules/event/index";

export const TOPBAR_HOST_ATTR = "data-wm-topbar";

export function resolveTopBarCenterZone(
  root: HTMLElement,
): HTMLElement | null {
  return root.querySelector('[data-wm-zone="center"]');
}

export function createTopBarHost(centerZone: HTMLElement): HTMLElement {
  const barHost = centerZone.ownerDocument.createElement("div");
  barHost.setAttribute(TOPBAR_HOST_ATTR, "true");
  barHost.style.flexShrink = "0";
  centerZone.prepend(barHost);
  return barHost;
}

export interface PanelSyncHost {
  updateAssets(): void;
  updateLayouts(): void;
  refreshCurrentPageCanvas(): void;
  renderPageIfCurrent(pageId?: ID): void;
  updateRoutes(): void;
  updateNavigations(): void;
  updateComponents(): void;
  onComponentUpdated(data: unknown): void;
  onProjectImported(): void;
  refreshInspector(): void;
  onPageRendered(): void;
  onComponentCanvasRendered(): void;
  onLayoutCanvasRendered(): void;
  onElementSelected(): void;
}

export interface PanelSyncBinding {
  readonly event: EventType;
  readonly apply: (host: PanelSyncHost, data: unknown) => void;
}

function pageIdFromData(data: unknown): ID | undefined {
  if (!data || typeof data !== "object") return undefined;
  const pageId = (data as { pageId?: unknown }).pageId;
  return typeof pageId === "string" ? (pageId as ID) : undefined;
}

export const PANEL_SYNC_BINDINGS: readonly PanelSyncBinding[] = [
  { event: "asset:created", apply: (host) => host.updateAssets() },
  { event: "asset:updated", apply: (host) => host.updateAssets() },
  { event: "asset:deleted", apply: (host) => host.updateAssets() },
  { event: "asset:uploaded", apply: (host) => host.updateAssets() },
  { event: "layout:created", apply: (host) => host.updateLayouts() },
  {
    event: "layout:updated",
    apply: (host) => {
      host.updateLayouts();
      host.refreshCurrentPageCanvas();
    },
  },
  {
    event: "layout:deleted",
    apply: (host) => {
      host.updateLayouts();
      host.refreshCurrentPageCanvas();
    },
  },
  {
    event: "layout:applied",
    apply: (host, data) => host.renderPageIfCurrent(pageIdFromData(data)),
  },
  { event: "route:created", apply: (host) => host.updateRoutes() },
  { event: "route:updated", apply: (host) => host.updateRoutes() },
  { event: "route:deleted", apply: (host) => host.updateRoutes() },
  { event: "navigation:created", apply: (host) => host.updateNavigations() },
  { event: "navigation:updated", apply: (host) => host.updateNavigations() },
  { event: "navigation:deleted", apply: (host) => host.updateNavigations() },
  { event: "component:created", apply: (host) => host.updateComponents() },
  { event: "component:updated", apply: (host, data) => host.onComponentUpdated(data) },
  { event: "component:deleted", apply: (host) => host.updateComponents() },
  { event: "project:imported", apply: (host) => host.onProjectImported() },
  { event: "inspector:context", apply: (host) => host.refreshInspector() },
  { event: "page:rendered", apply: (host) => host.onPageRendered() },
  {
    event: "component:canvas-rendered",
    apply: (host) => host.onComponentCanvasRendered(),
  },
  {
    event: "layout:canvas-rendered",
    apply: (host) => host.onLayoutCanvasRendered(),
  },
  { event: "element:selected", apply: (host) => host.onElementSelected() },
];

export function panelSyncEventKeys(): readonly EventType[] {
  return PANEL_SYNC_BINDINGS.map((binding) => binding.event);
}
