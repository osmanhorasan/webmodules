/**
 * @fileoverview Editör üst bar
 * @module panel/top-bar
 */
import type Editor from "../editor/editor.controllers";
import type { ResolvedTopBar } from "../../modules/editor/editor.types";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { CANVAS_VIEWPORT_WIDTHS } from "../canvas/canvas-viewport.controllers";

export const TOP_BAR_STYLES_ID = "wm-top-bar-styles" as const;
export const TOP_BAR_ROOT_CLASS = "wm-top-bar" as const;
export const TOP_BAR_VIEWPORT_CLASS = "wm-top-bar-viewport" as const;
export const TOP_BAR_VIEWPORT_BTN_CLASS = "wm-top-bar-viewport-btn" as const;
export const TOP_BAR_VIEWPORT_BTN_ACTIVE_CLASS = "is-active" as const;

const VIEWPORT_PRESETS: readonly {
  readonly id: CanvasViewportPreset;
  readonly label: string;
  readonly title: string;
}[] = [
  { id: "mobile", label: "Mobil", title: `Mobil (${CANVAS_VIEWPORT_WIDTHS.mobile}px)` },
  { id: "tablet", label: "Tablet", title: `Tablet (${CANVAS_VIEWPORT_WIDTHS.tablet}px)` },
  { id: "desktop", label: "PC", title: `Masaüstü (${CANVAS_VIEWPORT_WIDTHS.desktop}px)` },
  { id: "full", label: "Tam", title: "Tam genişlik" },
];

const CSS = `
.${TOP_BAR_ROOT_CLASS} {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding: 0 0.75rem;
  height: 100%;
  min-height: 2.75rem;
  background: var(--color-background, #fff);
  border-bottom: 1px solid var(--color-border, #e5e5e5);
  box-sizing: border-box;
}
.wm-top-bar-title {
  grid-column: 1;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text, #111);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-top-bar-status {
  font-size: 0.75rem;
  color: var(--color-textMuted, #888);
  flex-shrink: 0;
  margin-right: 0.375rem;
}
.${TOP_BAR_VIEWPORT_CLASS} {
  grid-column: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  flex-wrap: wrap;
}
.wm-top-bar-actions-wrap {
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  min-width: 0;
}
.${TOP_BAR_VIEWPORT_BTN_CLASS} {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 6px;
  background: var(--color-background, #fff);
  font-size: 0.6875rem;
  font-weight: 600;
  cursor: pointer;
  color: var(--color-textMuted, #666);
  white-space: nowrap;
}
.${TOP_BAR_VIEWPORT_BTN_CLASS}:hover {
  border-color: var(--color-primary, #6366f1);
  color: var(--color-primary, #6366f1);
}
.${TOP_BAR_VIEWPORT_BTN_CLASS}.${TOP_BAR_VIEWPORT_BTN_ACTIVE_CLASS} {
  border-color: var(--color-primary, #6366f1);
  color: var(--color-primary, #6366f1);
  background: color-mix(in srgb, var(--color-primary, #6366f1) 10%, transparent);
}
.wm-top-bar-actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  flex-shrink: 0;
}
.wm-top-bar-btn {
  padding: 0.25rem 0.625rem;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 6px;
  background: var(--color-background, #fff);
  font-size: 0.75rem;
  cursor: pointer;
  color: var(--color-text, #222);
}
.wm-top-bar-btn:hover {
  border-color: var(--color-primary, #6366f1);
  color: var(--color-primary, #6366f1);
}
.wm-top-bar-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(TOP_BAR_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = TOP_BAR_STYLES_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
}

export interface TopBarMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly config: ResolvedTopBar;
  readonly onSettings?: () => void;
  readonly onPreview?: () => void;
  readonly onViewportChange?: (preset: CanvasViewportPreset) => void;
  readonly initialViewport?: CanvasViewportPreset;
}

export interface TopBarMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  setViewportActive(preset: CanvasViewportPreset): void;
  destroy(): void;
}

export namespace TopBarController {
  export function mount(options: TopBarMountOptions): TopBarMountResult {
    const target = options.container;
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("header");
    root.className = TOP_BAR_ROOT_CLASS;

    const title = doc.createElement("span");
    title.className = "wm-top-bar-title";

    const status = doc.createElement("span");
    status.className = "wm-top-bar-status";

    const viewportGroup = doc.createElement("div");
    viewportGroup.className = TOP_BAR_VIEWPORT_CLASS;
    viewportGroup.setAttribute("role", "group");
    viewportGroup.setAttribute("aria-label", "Önizleme genişliği");

    const viewportButtons = new Map<CanvasViewportPreset, HTMLButtonElement>();
    let activeViewport = options.initialViewport ?? "desktop";

    const setViewportActive = (preset: CanvasViewportPreset) => {
      activeViewport = preset;
      for (const [id, btn] of viewportButtons) {
        btn.classList.toggle(TOP_BAR_VIEWPORT_BTN_ACTIVE_CLASS, id === preset);
        btn.setAttribute("aria-pressed", String(id === preset));
      }
    };

    for (const preset of VIEWPORT_PRESETS) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = TOP_BAR_VIEWPORT_BTN_CLASS;
      btn.textContent = preset.label;
      btn.title = preset.title;
      btn.addEventListener("click", () => {
        setViewportActive(preset.id);
        options.onViewportChange?.(preset.id);
      });
      viewportGroup.appendChild(btn);
      viewportButtons.set(preset.id, btn);
    }

    const actionsWrap = doc.createElement("div");
    actionsWrap.className = "wm-top-bar-actions-wrap";

    const actions = doc.createElement("div");
    actions.className = "wm-top-bar-actions";

    if (options.config.showUndoRedo) {
      const undoBtn = doc.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "wm-top-bar-btn";
      undoBtn.textContent = "Geri";
      undoBtn.addEventListener("click", () => options.editor.undo());
      actions.appendChild(undoBtn);

      const redoBtn = doc.createElement("button");
      redoBtn.type = "button";
      redoBtn.className = "wm-top-bar-btn";
      redoBtn.textContent = "İleri";
      redoBtn.addEventListener("click", () => options.editor.redo());
      actions.appendChild(redoBtn);
    }

    if (options.config.showPreview) {
      const previewBtn = doc.createElement("button");
      previewBtn.type = "button";
      previewBtn.className = "wm-top-bar-btn";
      previewBtn.textContent = "Önizle";
      previewBtn.addEventListener("click", () => options.onPreview?.());
      actions.appendChild(previewBtn);
    }

    if (options.config.showSettings) {
      const settingsBtn = doc.createElement("button");
      settingsBtn.type = "button";
      settingsBtn.className = "wm-top-bar-btn";
      settingsBtn.textContent = "Ayarlar";
      settingsBtn.addEventListener("click", () => options.onSettings?.());
      actions.appendChild(settingsBtn);
    }

    actionsWrap.append(status, actions);
    root.append(title, viewportGroup, actionsWrap);
    target.appendChild(root);

    setViewportActive(activeViewport);

    const refresh = () => {
      const project = options.editor.getProject();
      title.textContent = project.metadata.name;
      status.textContent = options.editor.getState().isDirty ? "Kaydedilmedi" : "Güncel";
    };

    refresh();

    return {
      root,
      refresh,
      setViewportActive,
      destroy() {
        root.remove();
      },
    };
  }
}
