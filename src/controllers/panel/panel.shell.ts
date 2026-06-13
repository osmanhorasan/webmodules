/**
 * @fileoverview Editör panel shell — varsayılan DOM mount ve özel container çözümleme
 * @module panel/shell
 */
import type { ID } from "../../modules/common/index";
import type {
  EditorPanel,
  EditorPanelLayout,
  EditorPanelZone,
  PanelZone,
} from "../../modules/panel/index";
import { EDITOR_PANEL_ATTR, EDITOR_ZONE_ATTR } from "../../modules/panel/index";

export const EDITOR_ROOT_CLASS = "wm-editor" as const;
export const EDITOR_ZONE_CLASS = "wm-zone" as const;
export const EDITOR_PANEL_CLASS = "wm-panel" as const;
export const EDITOR_PANEL_HEADER_CLASS = "wm-panel-header" as const;
export const EDITOR_PANEL_TITLE_CLASS = "wm-panel-title" as const;
export const EDITOR_PANEL_TOOLBAR_CLASS = "wm-panel-toolbar" as const;
export const EDITOR_PANEL_TOOLBAR_ATTR = "data-wm-panel-toolbar" as const;
export const EDITOR_PANEL_BODY_CLASS = "wm-panel-body" as const;
export const EDITOR_PANEL_CANVAS_CLASS = "wm-panel-canvas" as const;
export const EDITOR_STYLES_ID = "wm-editor-default-styles" as const;

const ZONE_ORDER: readonly PanelZone[] = [
  "left",
  "top",
  "center",
  "bottom",
  "right",
];

const DEFAULT_SHELL_CSS = `
.${EDITOR_ROOT_CLASS} {
  position: relative;
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  width: 100%;
  height: 100vh;
  max-height: 100vh;
  min-height: 0;
  overflow: hidden;
  background: var(--wm-color-surface);
  color: var(--wm-color-text);
  box-sizing: border-box;
}
.${EDITOR_ZONE_CLASS} {
  display: flex;
  flex-direction: column;
  min-height: 0;
  box-sizing: border-box;
}
.${EDITOR_ZONE_CLASS}-left,
.${EDITOR_ZONE_CLASS}-right {
  overflow: hidden;
  max-height: 100%;
  align-self: stretch;
}
.${EDITOR_ZONE_CLASS}-left {
  width: var(--wm-zone-left-size, 280px);
  flex-shrink: 0;
  border-right: 1px solid var(--wm-color-border);
  background: var(--wm-color-surface);
}
.${EDITOR_ZONE_CLASS}-right {
  width: var(--wm-zone-right-size, 320px);
  flex-shrink: 0;
  border-left: 1px solid var(--wm-color-border);
  background: var(--wm-color-surface);
}
.${EDITOR_ZONE_CLASS}-top,
.${EDITOR_ZONE_CLASS}-bottom {
  width: 100%;
  flex-shrink: 0;
  border-bottom: 1px solid var(--wm-color-border);
  background: var(--wm-color-surface);
}
.${EDITOR_ZONE_CLASS}-bottom {
  border-bottom: none;
  border-top: 1px solid var(--wm-color-border);
}
.${EDITOR_ZONE_CLASS}-center {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  max-height: 100%;
  overflow: hidden;
  background: var(--wm-color-bg);
}
.${EDITOR_PANEL_CLASS} {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-bottom: 1px solid var(--wm-color-border);
  box-sizing: border-box;
}
.${EDITOR_ZONE_CLASS}-left .${EDITOR_PANEL_CLASS}:last-child,
.${EDITOR_ZONE_CLASS}-right .${EDITOR_PANEL_CLASS}:last-child {
  border-bottom: none;
}
.${EDITOR_PANEL_CANVAS_CLASS} {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border-bottom: none;
  padding: var(--wm-gap-md, var(--space-md, 16px));
}
.${EDITOR_PANEL_HEADER_CLASS} {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--wm-gap-sm, var(--space-sm, 8px));
  padding: var(--wm-gap-sm, var(--space-sm, 8px)) var(--wm-gap-md, var(--space-md, 16px));
  font-family: var(--wm-font-heading);
  font-size: var(--wm-font-size-sm);
  font-weight: var(--wm-font-weight-bold, var(--font-fontWeightBold, 600));
  color: var(--wm-color-text-muted);
  background: var(--wm-color-surface);
  border-bottom: 1px solid var(--wm-color-border);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.${EDITOR_PANEL_TITLE_CLASS} {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.${EDITOR_PANEL_TOOLBAR_CLASS} {
  display: flex;
  align-items: center;
  gap: var(--wm-gap-xs, var(--space-xs, 4px));
  flex-shrink: 0;
}
.${EDITOR_PANEL_BODY_CLASS} {
  padding: var(--wm-gap-md, var(--space-md, 16px));
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
}
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="properties"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="theme"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="palette"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="assets"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="layouts"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="routes"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="navigations"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="components"] .${EDITOR_PANEL_BODY_CLASS},
.${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="api"] .${EDITOR_PANEL_BODY_CLASS} {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  width: 100%;
  min-width: 0;
  min-height: 0;
  padding: 0;
  overflow: hidden;
}
.wm-editor-block {
  display: block;
  min-height: 2rem;
  min-width: 2rem;
  padding: var(--wm-gap-xs, var(--space-xs, 4px));
  margin: var(--wm-gap-xs, var(--space-xs, 4px)) 0;
  border: 1px dashed color-mix(in srgb, var(--wm-color-border) 55%, var(--wm-color-text-muted) 45%);
  border-radius: var(--wm-radius-sm, var(--wm-radius-sm));
  box-sizing: border-box;
  transition: border-color var(--wm-motion-fast, 120ms ease);
}
.wm-editor-block:hover {
  border-color: color-mix(in srgb, var(--wm-color-primary) 55%, var(--wm-color-border) 45%);
}
.wm-editor-block:is(input, textarea, button, img, video, a) {
  width: auto;
  max-width: 100%;
}
.wm-block-just-added {
  outline: 2px solid var(--wm-color-primary);
  outline-offset: 2px;
}
`;

export interface PanelShellMountResult {
  readonly containers: Readonly<Record<ID, HTMLElement>>;
  readonly autoMounted: readonly HTMLElement[];
}

export type PanelContainerResolver = (
  target: HTMLElement | string,
  scope: HTMLElement,
) => HTMLElement;

export function resolvePanelSelector(
  scope: HTMLElement,
  target: HTMLElement | string,
): HTMLElement {
  if (typeof target !== "string") {
    return target;
  }

  const inScope = scope.querySelector(target);
  if (inScope instanceof HTMLElement) {
    return inScope;
  }

  const doc = scope.ownerDocument;

  if (target.startsWith("#")) {
    const byId = doc.getElementById(target.slice(1));
    if (byId) {
      return byId;
    }
  }

  const global = doc.querySelector(target);
  if (global instanceof HTMLElement) {
    return global;
  }

  throw new Error(
    `Panel container bulunamadı: ${target}. ` +
      `DOM'da bu elemanı oluşturun veya panel config'inden container kaldırın (otomatik mount).`,
  );
}

function ensureEditorRootLayout(
  root: HTMLElement,
  layout: EditorPanelLayout,
): void {
  ensureDefaultStyles(root.ownerDocument);

  if (!root.classList.contains(EDITOR_ROOT_CLASS)) {
    root.classList.add(EDITOR_ROOT_CLASS);
  }

  for (const zone of ZONE_ORDER) {
    const zoneConfig = layout.zones[zone];
    if (zoneConfig) {
      applyZoneSize(root, zone, zoneConfig);
    }
  }
}

function tagPanelElement(el: HTMLElement, panelId: ID): void {
  if (!el.hasAttribute(EDITOR_PANEL_ATTR)) {
    el.setAttribute(EDITOR_PANEL_ATTR, panelId);
  }
}

function panelSelector(panelId: ID): string {
  return `[${EDITOR_PANEL_ATTR}="${panelId}"]`;
}

function zoneSelector(zone: PanelZone): string {
  return `[${EDITOR_ZONE_ATTR}="${zone}"]`;
}

function ensureDefaultStyles(doc: Document): void {
  if (doc.getElementById(EDITOR_STYLES_ID)) return;

  const style = doc.createElement("style");
  style.id = EDITOR_STYLES_ID;
  style.textContent = DEFAULT_SHELL_CSS;
  doc.head.appendChild(style);
}

function applyZoneSize(
  root: HTMLElement,
  zone: PanelZone,
  zoneConfig: EditorPanelZone,
): void {
  if (!zoneConfig.defaultSize) return;

  const prop =
    zone === "left" || zone === "right"
      ? `--wm-zone-${zone}-size`
      : `--wm-zone-${zone}-size`;

  root.style.setProperty(prop, `${zoneConfig.defaultSize}px`);
}

function createZoneElement(doc: Document, zone: PanelZone): HTMLElement {
  const el = doc.createElement(
    zone === "center"
      ? "main"
      : zone === "top" || zone === "bottom"
        ? "div"
        : "aside",
  );
  el.className = `${EDITOR_ZONE_CLASS} ${EDITOR_ZONE_CLASS}-${zone}`;
  el.setAttribute(EDITOR_ZONE_ATTR, zone);
  return el;
}

function createPanelElement(doc: Document, panel: EditorPanel): HTMLElement {
  const el = doc.createElement(panel.type === "canvas" ? "div" : "section");
  el.className =
    panel.type === "canvas"
      ? `${EDITOR_PANEL_CLASS} ${EDITOR_PANEL_CANVAS_CLASS}`
      : EDITOR_PANEL_CLASS;
  el.setAttribute(EDITOR_PANEL_ATTR, panel.id);

  if (panel.type !== "canvas") {
    const header = doc.createElement("header");
    header.className = EDITOR_PANEL_HEADER_CLASS;

    if (panel.title) {
      const title = doc.createElement("span");
      title.className = EDITOR_PANEL_TITLE_CLASS;
      title.textContent = panel.title;
      header.appendChild(title);
    }

    const toolbar = doc.createElement("div");
    toolbar.className = EDITOR_PANEL_TOOLBAR_CLASS;
    toolbar.setAttribute(EDITOR_PANEL_TOOLBAR_ATTR, panel.id);
    header.appendChild(toolbar);

    el.appendChild(header);

    const body = doc.createElement("div");
    body.className = EDITOR_PANEL_BODY_CLASS;
    el.appendChild(body);
  }

  return el;
}

function findPanelElement(root: HTMLElement, panelId: ID): HTMLElement | null {
  return root.querySelector(panelSelector(panelId)) as HTMLElement | null;
}

function findZoneElement(
  root: HTMLElement,
  zone: PanelZone,
): HTMLElement | null {
  return root.querySelector(zoneSelector(zone)) as HTMLElement | null;
}

function hasManualShell(root: HTMLElement, layout: EditorPanelLayout): boolean {
  return ZONE_ORDER.some((zone) => {
    if (!layout.zones[zone]) return false;
    return Boolean(findZoneElement(root, zone));
  });
}

function findZoneForPanel(
  layout: EditorPanelLayout,
  panelId: ID,
): PanelZone | undefined {
  for (const zone of ZONE_ORDER) {
    if (layout.zones[zone]?.panels.includes(panelId)) {
      return zone;
    }
  }
  return undefined;
}

function ensureZoneElement(
  root: HTMLElement,
  layout: EditorPanelLayout,
  zone: PanelZone,
  doc: Document,
  autoMounted: HTMLElement[],
): HTMLElement {
  let zoneEl = findZoneElement(root, zone);
  if (zoneEl) {
    return zoneEl;
  }

  const zoneConfig = layout.zones[zone];
  if (zoneConfig) {
    applyZoneSize(root, zone, zoneConfig);
  }

  zoneEl = createZoneElement(doc, zone);
  root.appendChild(zoneEl);
  autoMounted.push(zoneEl);
  return zoneEl;
}

function ensureAutoPanelElement(
  root: HTMLElement,
  layout: EditorPanelLayout,
  panel: EditorPanel,
  doc: Document,
  autoMounted: HTMLElement[],
): HTMLElement {
  const existing = findPanelElement(root, panel.id);
  if (existing) {
    return existing;
  }

  const zone = findZoneForPanel(layout, panel.id);
  const parent = zone
    ? ensureZoneElement(root, layout, zone, doc, autoMounted)
    : root;

  const panelEl = createPanelElement(doc, panel);
  parent.appendChild(panelEl);
  autoMounted.push(panelEl);
  return panelEl;
}

export namespace PanelShell {
  export function mount(
    root: HTMLElement,
    layout: EditorPanelLayout,
    resolveExternal: PanelContainerResolver,
  ): PanelShellMountResult {
    const doc = root.ownerDocument;
    const autoMounted: HTMLElement[] = [];
    const containers: Record<ID, HTMLElement> = {};
    const panelsNeedingAutoMount = layout.panels.filter(
      (panel) => !panel.container && !findPanelElement(root, panel.id),
    );

    const needsFullAutoShell =
      !hasManualShell(root, layout) && panelsNeedingAutoMount.length > 0;

    if (
      needsFullAutoShell ||
      layout.panels.some((panel) => panel.container) ||
      panelsNeedingAutoMount.length > 0
    ) {
      ensureEditorRootLayout(root, layout);
    }

    if (needsFullAutoShell) {
      for (const zone of ZONE_ORDER) {
        const zoneConfig = layout.zones[zone];
        if (!zoneConfig) continue;

        const zoneEl = ensureZoneElement(root, layout, zone, doc, autoMounted);

        for (const panelId of zoneConfig.panels) {
          const panel = layout.panels.find((p) => p.id === panelId);
          if (!panel || panel.container) continue;
          if (findPanelElement(root, panel.id)) continue;

          const panelEl = createPanelElement(doc, panel);
          zoneEl.appendChild(panelEl);
          autoMounted.push(panelEl);
        }
      }
    } else {
      for (const panel of panelsNeedingAutoMount) {
        ensureAutoPanelElement(root, layout, panel, doc, autoMounted);
      }
    }

    for (const panel of layout.panels) {
      if (panel.container) {
        const resolved = resolveExternal(panel.container, root);
        tagPanelElement(resolved, panel.id);
        containers[panel.id] = resolved;
        continue;
      }

      const existing = findPanelElement(root, panel.id);
      if (existing) {
        containers[panel.id] = existing;
        continue;
      }

      throw new Error(
        `Panel container bulunamadı: ${panel.id}. ` +
          `container verin (ör. "#blocks") veya data-wm-panel="${panel.id}" ekleyin.`,
      );
    }

    return { containers, autoMounted };
  }

  export function unmount(autoMounted: readonly HTMLElement[]): void {
    for (const node of [...autoMounted].reverse()) {
      node.remove();
    }
  }
}
