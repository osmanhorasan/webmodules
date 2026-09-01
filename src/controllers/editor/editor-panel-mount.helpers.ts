/**
 * @fileoverview Chrome mount kararları — panel container, canvas host, kısayol, palet
 * @module editor/panel-mount
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { BlockLibrary } from "../../modules/block/index";
import type { EditorPanelLayout } from "../../modules/panel/index";
import type { PanelZoneRailSide } from "../panel/panel-zone-rail.controllers";
import type {
  ResolvedBlocksPanel,
  ResolvedPanelMount,
} from "../../modules/editor/editor.types";
import type { ProjectSchema } from "../../modules/project/index";
import { BlockControllers } from "../block/block.controllers";
import { listAllExtensionBlocks } from "../extension/extension-contribution-host.helpers";
import { filterOutDisabledExtensionContent } from "../extension/extension-content-visibility.helpers";
import { getLeftRailGroups } from "../panel/panel-layout.builder";
import { PanelZoneRail, type PanelZoneRailMountResult } from "../panel/panel-zone-rail.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "../panel/panel.shell";
import { shouldMountZoneRail } from "./editor-panel-ops.helpers";

export type EditorPanelMountResolver = (
  config: ResolvedPanelMount,
  fallback: ID,
) => HTMLElement | undefined;

export function resolveConfiguredPanelContainer(
  config: ResolvedPanelMount | null | undefined,
  fallbackPanelId: ID,
  resolve: EditorPanelMountResolver,
): HTMLElement | undefined {
  if (!config) return undefined;
  return resolve(
    { ...config, panelId: config.panelId ?? fallbackPanelId },
    fallbackPanelId,
  );
}

export function tryMountConfiguredPanel<T>(
  config: ResolvedPanelMount | null | undefined,
  fallbackPanelId: ID,
  resolve: EditorPanelMountResolver,
  mount: (container: HTMLElement) => T,
  onMissing?: (panelId: ID) => void,
): T | undefined {
  if (!config) return undefined;
  const container = resolveConfiguredPanelContainer(
    config,
    fallbackPanelId,
    resolve,
  );
  if (!container) {
    onMissing?.(config.panelId ?? fallbackPanelId);
    return undefined;
  }
  return mount(container);
}

export function resolveCanvasPanelHost(layout: EditorPanelLayout): HTMLElement {
  const canvasPanel = layout.panels.find((panel) => panel.type === "canvas");
  if (!canvasPanel?.container || typeof canvasPanel.container === "string") {
    throw new Error("Canvas panel container çözümlenemedi");
  }
  return canvasPanel.container;
}

export function isEditorShortcutBlockedState(params: {
  settingsOpen: boolean;
  previewOpen: boolean;
  assetPickerOpen: boolean;
  hasModalOverlay: boolean;
}): boolean {
  return (
    params.settingsOpen ||
    params.previewOpen ||
    params.assetPickerOpen ||
    params.hasModalOverlay
  );
}

export type TopBarShortcutCommand =
  | "save"
  | "export-file"
  | "undo"
  | "redo";

export function resolveTopBarShortcut(
  event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey">,
): TopBarShortcutCommand | undefined {
  const mod = event.ctrlKey || event.metaKey;
  if (!mod) return undefined;
  const key = event.key.toLowerCase();
  if (key === "s") return event.shiftKey ? "export-file" : "save";
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y") return "redo";
  return undefined;
}

export function applyTopBarShortcut(
  command: TopBarShortcutCommand,
  actions: {
    save: () => void;
    exportFile: () => void;
    undo: () => void;
    redo: () => void;
  },
): void {
  if (command === "save") {
    actions.save();
    return;
  }
  if (command === "export-file") {
    actions.exportFile();
    return;
  }
  if (command === "undo") {
    actions.undo();
    return;
  }
  actions.redo();
}

export function collectPaletteComponents(
  project: ProjectSchema,
  config: ResolvedBlocksPanel | null | undefined,
): Component[] {
  const byId = new Map<ID, Component>();
  for (const component of config?.components ?? []) {
    byId.set(component.id, component);
  }
  if (config?.includeProjectComponents !== false) {
    for (const component of filterOutDisabledExtensionContent(
      project.components,
      project,
    )) {
      byId.set(component.id, component);
    }
  }
  return [...byId.values()];
}

export function buildEditorBlockLibrary(
  project: ProjectSchema,
  config: ResolvedBlocksPanel | null | undefined,
): BlockLibrary {
  const externalBlocks = (config?.blocks ?? []).map(
    BlockControllers.fromBlockInput,
  );
  const extensionBlocks = listAllExtensionBlocks().map(
    BlockControllers.fromBlockInput,
  );
  return BlockControllers.buildLibrary(
    collectPaletteComponents(project, config),
    BlockControllers.getBuiltinDefinitions(),
    config?.includeBuiltins !== false,
    [...externalBlocks, ...extensionBlocks],
  );
}

export function createPagesPanelShell(container: HTMLElement): {
  pagesBody: HTMLElement;
  layersBody: HTMLElement;
} {
  const doc = container.ownerDocument;
  const queried = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  const panelBody =
    queried instanceof HTMLElement
      ? queried
      : container.classList.contains(EDITOR_PANEL_BODY_CLASS)
        ? container
        : container;

  const root = doc.createElement("div");
  root.className = "wm-pages-panel-root";

  const pagesSection = doc.createElement("section");
  pagesSection.className = "wm-pages-panel-section is-pages";
  const pagesBody = doc.createElement("div");
  pagesBody.className = "wm-pages-panel-section-body";
  pagesSection.appendChild(pagesBody);

  const layersSection = doc.createElement("section");
  layersSection.className = "wm-pages-panel-section is-layers";
  const layersHeader = doc.createElement("div");
  layersHeader.className = "wm-pages-panel-section-header";
  const layersTitle = doc.createElement("h3");
  layersTitle.className = "wm-pages-panel-section-title";
  layersTitle.textContent = "Katmanlar";
  layersHeader.appendChild(layersTitle);
  const layersBody = doc.createElement("div");
  layersBody.className = "wm-pages-panel-section-body";
  layersSection.append(layersHeader, layersBody);

  root.append(pagesSection, layersSection);
  panelBody.appendChild(root);
  return { pagesBody, layersBody };
}

export function mountZoneRailIfNeeded(
  root: HTMLElement,
  layout: EditorPanelLayout,
  zone: PanelZoneRailSide,
  previous?: PanelZoneRailMountResult | null,
): PanelZoneRailMountResult | undefined {
  const zoneEl = root.querySelector(
    `[data-wm-zone="${zone}"]`,
  ) as HTMLElement | null;
  const panelIds = layout.zones[zone]?.panels ?? [];
  if (!shouldMountZoneRail(zoneEl, panelIds) || !zoneEl) {
    return undefined;
  }
  previous?.destroy();
  return PanelZoneRail.mount(
    zoneEl,
    panelIds,
    layout.panels,
    zone,
    panelIds[0],
    zone === "left" ? getLeftRailGroups(panelIds) : undefined,
  );
}
