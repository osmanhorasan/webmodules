/**
 * @fileoverview Panel başlık toolbar mount
 * @module panel/toolbar
 */
import type { ID } from "../../modules/common/index";
import type {
  EditorPanel,
  PanelToolbarAction,
  PanelToolbarBuiltinAction,
  PanelToolbarConfig,
  PanelToolbarCustomAction,
  PanelType,
} from "../../modules/panel/index";
import {
  EDITOR_PANEL_HEADER_CLASS,
  EDITOR_PANEL_TITLE_CLASS,
  EDITOR_PANEL_TOOLBAR_ATTR,
  EDITOR_PANEL_TOOLBAR_CLASS,
  resolvePanelSelector,
} from "./panel.shell";

export const PANEL_TOOLBAR_STYLES_ID = "wm-panel-toolbar-styles" as const;

const BUILTIN_LABELS: Record<PanelToolbarBuiltinAction, string> = {
  add: "Ekle",
  delete: "Sil",
  edit: "Düzenle",
  refresh: "Yenile",
};

const DEFAULT_ACTIONS: Record<PanelType, readonly PanelToolbarBuiltinAction[]> = {
  layers: ["add", "edit", "delete"],
  palette: ["add"],
  inspector: ["edit"],
  properties: ["edit"],
  theme: ["add", "refresh"],
  assets: ["add", "edit", "delete"],
  layouts: ["add", "edit", "delete"],
  routes: ["add", "edit", "delete"],
  navigations: ["add", "edit", "delete"],
  components: ["add", "edit", "delete"],
  api: ["add", "delete"],
  settings: ["edit"],
  canvas: [],
  custom: ["add", "refresh"],
};

const BUILTIN_ICONS: Record<PanelToolbarBuiltinAction, string> = {
  add: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  delete: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M6 7v5M10 7v5M4 4l.5 9a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L12 4" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  edit: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2l3 3-8 8H3v-3l8-8z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  refresh: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.45-3.52M13 3v3h-3" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

const TOOLBAR_CSS = `
.${EDITOR_PANEL_HEADER_CLASS} {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--wm-gap-sm, 8px);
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
  gap: var(--wm-gap-xs, 4px);
  flex-shrink: 0;
}
.wm-panel-toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  padding: 0;
  border: none;
  border-radius: var(--wm-radius-sm, 4px);
  background: transparent;
  color: var(--wm-color-text-muted);
  font-family: var(--wm-font-body);
  cursor: pointer;
  transition: background var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-panel-toolbar-btn:hover {
  background: color-mix(in srgb, var(--wm-color-surface) 80%, var(--wm-color-primary) 20%);
  color: var(--wm-color-text);
}
.wm-panel-toolbar-btn svg {
  width: 0.875rem;
  height: 0.875rem;
}
.wm-zone-rail-zone .wm-panel-toolbar-btn {
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  background: var(--wm-color-bg);
  color: var(--wm-color-text-muted);
  transition: border-color var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease), background var(--wm-motion-fast, 120ms ease);
}
.wm-zone-rail-zone .wm-panel-toolbar-btn:hover {
  border-color: var(--wm-color-primary);
  color: var(--wm-color-primary);
  background: var(--wm-color-bg);
}
.wm-zone-rail-zone .wm-panel-toolbar-btn[data-action="delete"]:hover {
  border-color: var(--wm-color-error);
  color: var(--wm-color-error);
}
`;

export type PanelToolbarHandler = (
  action: PanelToolbarBuiltinAction | ID,
  panel: EditorPanel,
) => void;

export interface PanelToolbarMountOptions {
  readonly panel: EditorPanel;
  readonly panelElement: HTMLElement;
  readonly config?: PanelToolbarConfig;
  readonly scope: HTMLElement;
  readonly onAction: PanelToolbarHandler;
}

export interface PanelToolbarMountResult {
  readonly toolbar: HTMLElement;
  destroy(): void;
}

function ensureToolbarStyles(doc: Document): void {
  if (doc.getElementById(PANEL_TOOLBAR_STYLES_ID)) return;

  const style = doc.createElement("style");
  style.id = PANEL_TOOLBAR_STYLES_ID;
  style.textContent = TOOLBAR_CSS;
  doc.head.appendChild(style);
}

function isCustomAction(action: PanelToolbarAction): action is PanelToolbarCustomAction {
  return typeof action === "object" && "id" in action;
}

export function resolvePanelToolbarConfig(
  panel: EditorPanel,
  toolbar?: boolean | PanelToolbarConfig,
): PanelToolbarConfig | null {
  if (panel.type === "canvas") {
    if (toolbar === undefined || toolbar === true) return null;
    if (toolbar === false) return null;
    return toolbar.enabled === false ? null : toolbar;
  }

  if (toolbar === false) return null;
  if (toolbar === true || toolbar === undefined) {
    return { enabled: true };
  }
  if (toolbar.enabled === false) return null;
  return toolbar;
}

export function resolveToolbarActions(
  panel: EditorPanel,
  config: PanelToolbarConfig,
): PanelToolbarAction[] {
  if (config.actions?.length) {
    return [...config.actions];
  }

  const defaults = [...DEFAULT_ACTIONS[panel.type]];
  if (!config.hidden?.length) {
    return defaults;
  }

  return defaults.filter((action) => !config.hidden!.includes(action));
}

function ensurePanelHeader(panelElement: HTMLElement, title?: string): HTMLElement {
  let header = panelElement.querySelector(
    `.${EDITOR_PANEL_HEADER_CLASS}`,
  ) as HTMLElement | null;

  if (!header) {
    header = panelElement.ownerDocument.createElement("header");
    header.className = EDITOR_PANEL_HEADER_CLASS;
    panelElement.prepend(header);
  }

  let titleEl = header.querySelector(
    `.${EDITOR_PANEL_TITLE_CLASS}`,
  ) as HTMLElement | null;

  if (!titleEl) {
    titleEl = panelElement.ownerDocument.createElement("span");
    titleEl.className = EDITOR_PANEL_TITLE_CLASS;
    header.prepend(titleEl);
  }

  if (title) {
    titleEl.textContent = title;
  }

  return header;
}

function resolveToolbarElement(
  panel: EditorPanel,
  panelElement: HTMLElement,
  config: PanelToolbarConfig,
  scope: HTMLElement,
): HTMLElement {
  if (config.container) {
    return typeof config.container === "string"
      ? resolvePanelSelector(scope, config.container)
      : config.container;
  }

  const header = ensurePanelHeader(panelElement, panel.title);
  let toolbar = header.querySelector(
    `[${EDITOR_PANEL_TOOLBAR_ATTR}]`,
  ) as HTMLElement | null;

  if (!toolbar) {
    toolbar = panelElement.ownerDocument.createElement("div");
    toolbar.className = EDITOR_PANEL_TOOLBAR_CLASS;
    toolbar.setAttribute(EDITOR_PANEL_TOOLBAR_ATTR, panel.id);
    header.appendChild(toolbar);
  }

  return toolbar;
}

export namespace PanelToolbarController {
  export function mount(
    options: PanelToolbarMountOptions,
  ): PanelToolbarMountResult | null {
    const config = resolvePanelToolbarConfig(
      options.panel,
      options.panel.toolbar ?? options.config,
    );

    if (!config) {
      return null;
    }

    const actions = resolveToolbarActions(options.panel, config);
    if (!actions.length) {
      return null;
    }

    const doc = options.panelElement.ownerDocument;
    ensureToolbarStyles(doc);

    const toolbar = resolveToolbarElement(
      options.panel,
      options.panelElement,
      config,
      options.scope,
    );

    toolbar.replaceChildren();

    for (const action of actions) {
      const button = doc.createElement("button");
      button.type = "button";
      button.className = "wm-panel-toolbar-btn";

      if (isCustomAction(action)) {
        button.title = action.title ?? action.label;
        button.dataset.actionId = action.id;
        button.innerHTML = action.icon ?? action.label.slice(0, 1);
        button.addEventListener("click", () => {
          options.onAction(action.id, options.panel);
        });
      } else {
        button.title = BUILTIN_LABELS[action];
        button.dataset.action = action;
        button.innerHTML = BUILTIN_ICONS[action];
        button.addEventListener("click", () => {
          options.onAction(action, options.panel);
        });
      }

      toolbar.appendChild(button);
    }

    return {
      toolbar,
      destroy() {
        toolbar.replaceChildren();
      },
    };
  }
}
