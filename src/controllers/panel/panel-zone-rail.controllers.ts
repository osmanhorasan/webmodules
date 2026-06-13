/**
 * @fileoverview Sol/sağ panel ikon navigasyonu (tek aktif panel)
 * @module panel/zone-rail
 */
import type { ID } from "../../modules/common/index";
import { EDITOR_PANEL_ATTR, type EditorPanel } from "../../modules/panel/index";
import { EDITOR_PANEL_CLASS } from "./panel.shell";

export const ZONE_RAIL_NAV_CLASS = "wm-zone-rail-nav" as const;
export const ZONE_RAIL_ZONE_CLASS = "wm-zone-rail-zone" as const;
export const ZONE_RAIL_ZONE_LEFT_CLASS = "wm-zone-rail-left" as const;
export const ZONE_RAIL_ZONE_RIGHT_CLASS = "wm-zone-rail-right" as const;
export const ZONE_RAIL_CONTENT_CLASS = "wm-zone-rail-content" as const;
export const ZONE_RAIL_PANEL_CLASS = "wm-zone-rail-panel" as const;
export const ZONE_RAIL_BTN_CLASS = "wm-zone-rail-btn" as const;
export const ZONE_RAIL_BTN_ACTIVE_CLASS = "is-active" as const;
export const ZONE_RAIL_SEP_CLASS = "wm-zone-rail-sep" as const;
export const ZONE_RAIL_STYLES_ID = "wm-zone-rail-styles" as const;

/** @deprecated PanelZoneRail kullanın */
export const LEFT_RAIL_CLASS = ZONE_RAIL_NAV_CLASS;
export const LEFT_RAIL_ZONE_CLASS = ZONE_RAIL_ZONE_CLASS;
export const LEFT_RAIL_CONTENT_CLASS = ZONE_RAIL_CONTENT_CLASS;
export const LEFT_RAIL_PANEL_CLASS = ZONE_RAIL_PANEL_CLASS;
export const LEFT_RAIL_BTN_CLASS = ZONE_RAIL_BTN_CLASS;
export const LEFT_RAIL_BTN_ACTIVE_CLASS = ZONE_RAIL_BTN_ACTIVE_CLASS;
export const LEFT_RAIL_SEP_CLASS = ZONE_RAIL_SEP_CLASS;
export const LEFT_RAIL_STYLES_ID = ZONE_RAIL_STYLES_ID;

const PANEL_ICONS: Record<string, string> = {
  palette: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  assets: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l4.586-4.586a2 2 0 0 1 2.828 0L16 16m-2-2l1.586-1.586a2 2 0 0 1 2.828 0L20 14M6 20h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  layouts: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 9h18M9 21V9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
  components: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L3 9l9 5 9-5-9-5zm0 7L3 16l9 5 9-5-9-5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  routes: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="19" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="18" cy="5" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 19h5a4 4 0 0 0 4-4V9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
  navigations: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  theme: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 8 12.7c-.5-2.2-2.2-3.4-3.5-3.4-.8 0-1.5.5-1.8 1.2-.4 1-.9 1.8-2.7 1.8-2.2 0-3.5-2.4-3.5-5.2 0-4.1 2.9-7.1 6.5-7.1z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
  properties: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
  api: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M16 11l4 2-4 2v-4z" fill="currentColor"/></svg>`,
};

const RAIL_PANEL_BODY_IDS = [
  "theme",
  "palette",
  "layers",
  "assets",
  "layouts",
  "routes",
  "navigations",
  "components",
  "properties",
  "api",
];

const ZONE_RAIL_CSS = `
.${ZONE_RAIL_ZONE_CLASS} {
  flex-direction: row !important;
  padding: 0 !important;
  min-width: 0;
}
.${ZONE_RAIL_NAV_CLASS} {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--wm-gap-xs, 4px);
  width: 3rem;
  flex-shrink: 0;
  padding: var(--wm-gap-sm, 8px) 0;
  background: var(--wm-color-bg);
}
.${ZONE_RAIL_ZONE_LEFT_CLASS} .${ZONE_RAIL_NAV_CLASS} {
  border-right: 1px solid var(--wm-color-border);
}
.${ZONE_RAIL_ZONE_RIGHT_CLASS} .${ZONE_RAIL_NAV_CLASS} {
  border-left: 1px solid var(--wm-color-border);
}
.${ZONE_RAIL_SEP_CLASS} {
  width: 1.5rem;
  height: 1px;
  background: var(--wm-color-border);
  margin: var(--wm-gap-xs, 4px) 0;
}
.${ZONE_RAIL_BTN_CLASS} {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: none;
  border-radius: var(--wm-radius-md, 8px);
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  transition: background var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.${ZONE_RAIL_BTN_CLASS} svg {
  width: 1.125rem;
  height: 1.125rem;
}
.${ZONE_RAIL_BTN_CLASS}:hover {
  background: var(--wm-color-surface);
  color: var(--wm-color-text);
}
.${ZONE_RAIL_BTN_CLASS}.${ZONE_RAIL_BTN_ACTIVE_CLASS} {
  background: color-mix(in srgb, var(--wm-color-primary) 12%, transparent);
  color: var(--wm-color-primary);
}
.${ZONE_RAIL_CONTENT_CLASS} {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  align-items: stretch;
}
.${ZONE_RAIL_CONTENT_CLASS} > .${EDITOR_PANEL_CLASS} {
  width: 100%;
  max-width: 100%;
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS} {
  display: none;
  flex: 1 1 0;
  width: 100%;
  min-width: 0;
  min-height: 0;
  border-bottom: none;
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}.${ZONE_RAIL_PANEL_CLASS} {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="theme"] .wm-panel-header {
  display: none;
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}:not([${EDITOR_PANEL_ATTR}="theme"]) .wm-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--wm-gap-sm, 8px);
  padding: var(--wm-gap-md, 14px) var(--wm-gap-md, 16px);
  border-bottom: 1px solid var(--wm-color-border);
  flex-shrink: 0;
  text-transform: none;
  letter-spacing: -0.01em;
  font-family: var(--wm-font-heading);
  font-weight: var(--wm-font-weight-bold);
  font-size: var(--wm-font-size-lg);
  color: var(--wm-color-text);
  background: var(--wm-color-bg);
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}:not([${EDITOR_PANEL_ATTR}="theme"]) .wm-panel-title {
  flex: 1 1 auto;
  min-width: 0;
  font-family: var(--wm-font-heading);
  font-size: var(--wm-font-size-lg);
  font-weight: var(--wm-font-weight-bold);
  color: inherit;
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}:not([${EDITOR_PANEL_ATTR}="theme"]) .wm-panel-toolbar {
  gap: var(--wm-gap-sm, 8px);
  flex-shrink: 0;
}
${RAIL_PANEL_BODY_IDS.map(
  (id) =>
    `.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="${id}"] .wm-panel-body`,
).join(",\n")} {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  width: 100%;
  min-width: 0;
  min-height: 0;
  padding: 0;
  overflow-x: hidden;
  overflow-y: auto;
}
.${ZONE_RAIL_ZONE_CLASS} .${EDITOR_PANEL_CLASS}[${EDITOR_PANEL_ATTR}="layers"] .wm-panel-body {
  padding: var(--wm-gap-sm, 8px);
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(ZONE_RAIL_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = ZONE_RAIL_STYLES_ID;
  style.textContent = ZONE_RAIL_CSS;
  doc.head.appendChild(style);
}

function panelIcon(type: string): string {
  return PANEL_ICONS[type] ?? PANEL_ICONS.palette!;
}

export type PanelZoneRailSide = "left" | "right";

export interface PanelZoneRailMountResult {
  readonly setActive: (panelId: ID) => void;
  readonly destroy: () => void;
}

export namespace PanelZoneRail {
  export function mount(
    zoneEl: HTMLElement,
    panelIds: readonly ID[],
    panels: readonly EditorPanel[],
    side: PanelZoneRailSide,
    initialPanelId?: ID,
    groups?: readonly (readonly ID[])[],
  ): PanelZoneRailMountResult {
    const doc = zoneEl.ownerDocument;
    ensureStyles(doc);

    const zoneClass =
      side === "left" ? ZONE_RAIL_ZONE_LEFT_CLASS : ZONE_RAIL_ZONE_RIGHT_CLASS;

    if (zoneEl.classList.contains(ZONE_RAIL_ZONE_CLASS)) {
      return { setActive: () => undefined, destroy: () => undefined };
    }

    const rail = doc.createElement("nav");
    rail.className = ZONE_RAIL_NAV_CLASS;
    rail.setAttribute("aria-label", side === "left" ? "Sol panel" : "Sağ panel");

    const content = doc.createElement("div");
    content.className = ZONE_RAIL_CONTENT_CLASS;

    const panelElements: HTMLElement[] = [];
    for (const panelId of panelIds) {
      const el = zoneEl.querySelector(
        `[${EDITOR_PANEL_ATTR}="${panelId}"]`,
      ) as HTMLElement | null;
      if (el) {
        panelElements.push(el);
        content.appendChild(el);
      }
    }

    const buttons: HTMLButtonElement[] = [];
    let activeId = initialPanelId ?? panelIds[0];

    const setActive = (panelId: ID) => {
      activeId = panelId;
      for (const btn of buttons) {
        const isActive = btn.dataset.panelId === panelId;
        btn.classList.toggle(ZONE_RAIL_BTN_ACTIVE_CLASS, isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      }
      for (const el of panelElements) {
        const isActive = el.getAttribute(EDITOR_PANEL_ATTR) === panelId;
        el.classList.toggle(ZONE_RAIL_PANEL_CLASS, isActive);
      }
    };

    const railGroups = groups && groups.length > 0 ? groups : [panelIds];

    for (let gi = 0; gi < railGroups.length; gi++) {
      if (gi > 0) {
        const sep = doc.createElement("div");
        sep.className = ZONE_RAIL_SEP_CLASS;
        sep.setAttribute("role", "separator");
        rail.appendChild(sep);
      }

      for (const panelId of railGroups[gi]!) {
        if (!panelIds.includes(panelId)) continue;
        const meta = panels.find((panel) => panel.id === panelId);
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = ZONE_RAIL_BTN_CLASS;
        btn.dataset.panelId = panelId;
        btn.title = meta?.title ?? panelId;
        btn.setAttribute("aria-label", meta?.title ?? panelId);
        btn.innerHTML = panelIcon(meta?.type ?? "custom");
        btn.addEventListener("click", () => setActive(panelId));
        rail.appendChild(btn);
        buttons.push(btn);
      }
    }

    zoneEl.classList.add(ZONE_RAIL_ZONE_CLASS, zoneClass);

    if (side === "left") {
      zoneEl.prepend(rail);
      zoneEl.appendChild(content);
    } else {
      zoneEl.prepend(content);
      zoneEl.appendChild(rail);
    }

    if (activeId) {
      setActive(activeId);
    }

    const destroy = () => {
      for (const el of panelElements) {
        zoneEl.appendChild(el);
      }
      rail.remove();
      content.remove();
      zoneEl.classList.remove(ZONE_RAIL_ZONE_CLASS, zoneClass);
    };

    return { setActive, destroy };
  }
}

/** @deprecated PanelZoneRail kullanın */
export namespace PanelLeftRail {
  export function mount(
    zoneEl: HTMLElement,
    panelIds: readonly ID[],
    panels: readonly EditorPanel[],
    initialPanelId?: ID,
    groups?: readonly (readonly ID[])[],
  ): PanelZoneRailMountResult {
    return PanelZoneRail.mount(zoneEl, panelIds, panels, "left", initialPanelId, groups);
  }
}
