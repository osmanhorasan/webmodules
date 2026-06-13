/**
 * @fileoverview Editör üst bar
 * @module panel/top-bar
 */
import type { ID } from "../../modules/common/index";
import type Editor from "../editor/editor.controllers";
import type { ResolvedTopBar } from "../../modules/editor/editor.types";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { CANVAS_VIEWPORT_WIDTHS } from "../canvas/canvas-viewport.controllers";

export const TOP_BAR_STYLES_ID = "wm-top-bar-styles" as const;
export const TOP_BAR_SHELL_CLASS = "wm-top-bar-shell" as const;
export const TOP_BAR_ROOT_CLASS = "wm-top-bar" as const;
export const TOP_BAR_VIEWPORT_CLASS = "wm-top-bar-viewport" as const;
export const TOP_BAR_VIEWPORT_BTN_CLASS = "wm-top-bar-viewport-btn" as const;
export const TOP_BAR_VIEWPORT_BTN_ACTIVE_CLASS = "is-active" as const;

const ICON_UNDO = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8H11a3 3 0 1 0 0-6H9.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 5.5L3.5 8l2 2.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_REDO = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 8H5a3 3 0 1 1 0-6H6.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 5.5l2 2.5-2 2.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_SAVE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.75h7.6L13 5.15V13a1.25 1.25 0 0 1-1.25 1.25H3A1.25 1.25 0 0 1 1.75 13V3.75A1.25 1.25 0 0 1 3 2.75z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M5.5 2.75V6h4V2.75M5.5 13h5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`;
const ICON_DOWNLOAD = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7M5.5 7 8 9.5 10.5 7" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 11.5v1.25A1.25 1.25 0 0 0 4.25 14h7.5A1.25 1.25 0 0 0 13 12.75V11.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>`;
const ICON_UPLOAD = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 9.5V2.5M5.5 5 8 2.5 10.5 5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 11.5v1.25A1.25 1.25 0 0 0 4.25 14h7.5A1.25 1.25 0 0 0 13 12.75V11.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>`;
const ICON_PREVIEW = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.75 8s2.25-4.25 6.25-4.25S14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><circle cx="8" cy="8" r="1.75" fill="none" stroke="currentColor" stroke-width="1.15"/></svg>`;
const ICON_SETTINGS = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="1.75" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M8 1.75v1.35M8 12.9v1.35M1.75 8h1.35M12.9 8h1.35M3.6 3.6l.95.95M11.45 11.45l.95.95M3.6 12.4l.95-.95M11.45 4.55l.95-.95" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`;
const ICON_PUBLISH = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5l1.6 4.9h5.2l-4.2 3.05 1.6 4.9L8 12.3l-3.8 2.65 1.6-4.9-4.2-3.05h5.2L8 2.5z" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/></svg>`;
const ICON_MOBILE = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="12.25" r="0.55" fill="currentColor"/></svg>`;
const ICON_TABLET = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.5" width="10" height="11" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="11.75" r="0.55" fill="currentColor"/></svg>`;
const ICON_DESKTOP = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M6 13.5h4M8 11v2.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_FULL = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5V2.75h1.75M11.75 2.75H13.5V4.5M13.5 11.5V13.25H11.75M4.25 13.25H2.5V11.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const VIEWPORT_PRESETS: readonly {
  readonly id: CanvasViewportPreset;
  readonly label: string;
  readonly title: string;
  readonly icon: string;
}[] = [
  { id: "mobile", label: "Mobil", title: `Mobil (${CANVAS_VIEWPORT_WIDTHS.mobile}px)`, icon: ICON_MOBILE },
  { id: "tablet", label: "Tablet", title: `Tablet (${CANVAS_VIEWPORT_WIDTHS.tablet}px)`, icon: ICON_TABLET },
  { id: "desktop", label: "PC", title: `Masaüstü (${CANVAS_VIEWPORT_WIDTHS.desktop}px)`, icon: ICON_DESKTOP },
  { id: "full", label: "Tam", title: "Tam genişlik", icon: ICON_FULL },
];

const CSS = `
.${TOP_BAR_SHELL_CLASS} {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}
.${TOP_BAR_ROOT_CLASS} {
  display: flex;
  align-items: center;
  gap: var(--wm-gap-sm, 8px);
  padding: 0 var(--wm-gap-md, 12px);
  height: 100%;
  min-height: 2.75rem;
  position: relative;
  background: var(--wm-color-bg);
  border-bottom: 1px solid var(--wm-color-border);
  box-sizing: border-box;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
}
.wm-top-bar-left {
  display: flex;
  align-items: center;
  gap: var(--wm-gap-sm, 8px);
  min-width: 0;
  flex: 0 1 auto;
  max-width: 34%;
}
.wm-top-bar-title {
  min-width: 0;
  font-size: var(--wm-font-size-sm, 14px);
  font-weight: var(--wm-font-weight-bold);
  color: var(--wm-color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-top-bar-page-select {
  min-width: 0;
  max-width: 11rem;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 8px);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  background: var(--wm-color-bg);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text);
  cursor: pointer;
}
.${TOP_BAR_VIEWPORT_CLASS} {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  background: var(--wm-color-surface);
  max-width: calc(100% - 14rem);
}
.${TOP_BAR_VIEWPORT_BTN_CLASS} {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--wm-gap-xs, 4px);
  min-width: 1.75rem;
  min-height: 1.75rem;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 8px);
  border: 1px solid transparent;
  border-radius: calc(var(--wm-radius-md, 8px) - 2px);
  background: transparent;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm, 11px);
  font-weight: var(--wm-font-weight-medium, 500);
  cursor: pointer;
  color: var(--wm-color-text-muted);
  white-space: nowrap;
  transition: background var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.${TOP_BAR_VIEWPORT_BTN_CLASS} svg {
  width: 0.875rem;
  height: 0.875rem;
  flex-shrink: 0;
}
.${TOP_BAR_VIEWPORT_BTN_CLASS}:hover {
  color: var(--wm-color-primary);
  background: color-mix(in srgb, var(--wm-color-primary) 8%, transparent);
}
.${TOP_BAR_VIEWPORT_BTN_CLASS}.${TOP_BAR_VIEWPORT_BTN_ACTIVE_CLASS} {
  color: var(--wm-color-primary);
  background: color-mix(in srgb, var(--wm-color-primary) 12%, var(--wm-color-bg));
  border-color: color-mix(in srgb, var(--wm-color-primary) 25%, transparent);
}
.wm-top-bar-right {
  flex: 1 1 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--wm-gap-sm, 8px);
  min-width: 0;
}
.wm-top-bar-status {
  font-size: var(--wm-font-size-sm, 11px);
  color: var(--wm-color-text-muted);
  flex-shrink: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 9rem;
}
.wm-top-bar-actions {
  display: flex;
  align-items: center;
  gap: var(--wm-gap-xs, 4px);
  flex-shrink: 0;
}
.wm-top-bar-divider {
  width: 1px;
  height: 1.25rem;
  background: var(--wm-color-border);
  flex-shrink: 0;
  margin: 0 2px;
}
.wm-top-bar-btn-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--wm-radius-sm, 4px);
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  transition: background var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease), border-color var(--wm-motion-fast, 120ms ease);
}
.wm-top-bar-btn-icon svg {
  width: 0.9375rem;
  height: 0.9375rem;
}
.wm-top-bar-btn-icon:hover {
  color: var(--wm-color-primary);
  background: color-mix(in srgb, var(--wm-color-surface) 80%, var(--wm-color-primary) 20%);
}
.wm-top-bar-btn-icon:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.wm-top-bar-btn-icon.is-active {
  color: var(--wm-color-primary);
  border-color: color-mix(in srgb, var(--wm-color-primary) 30%, transparent);
  background: color-mix(in srgb, var(--wm-color-primary) 10%, var(--wm-color-bg));
}
.wm-top-bar-layout-banner {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--wm-gap-sm, 8px);
  padding: var(--wm-gap-xs, 6px) var(--wm-gap-md, 12px);
  background: color-mix(in srgb, var(--wm-color-warning) 12%, var(--wm-color-bg));
  border-bottom: 1px solid color-mix(in srgb, var(--wm-color-warning) 35%, var(--wm-color-border));
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text);
}
.wm-top-bar-layout-banner.is-visible {
  display: flex;
}
.wm-top-bar-layout-exit {
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 10px);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-sm, 4px);
  background: var(--wm-color-bg);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  cursor: pointer;
}
.wm-top-bar-layout-exit:hover {
  border-color: var(--wm-color-primary);
  color: var(--wm-color-primary);
}
.wm-top-bar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 1.75rem;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 12px);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  background: var(--wm-color-bg);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  cursor: pointer;
  color: var(--wm-color-text);
  white-space: nowrap;
}
.wm-top-bar-btn:hover {
  border-color: var(--wm-color-primary);
  color: var(--wm-color-primary);
}
@media (max-width: 900px) {
  .wm-top-bar-viewport-label {
    display: none;
  }
}
`;

function ensureStyles(doc: Document): void {
  let style = doc.getElementById(TOP_BAR_STYLES_ID) as HTMLStyleElement | null;
  if (!style) {
    style = doc.createElement("style");
    style.id = TOP_BAR_STYLES_ID;
    doc.head.appendChild(style);
  }
  style.textContent = CSS;
}

function formatSaveStatus(
  isDirty: boolean,
  lastSaved?: string,
  saveError?: string,
): string {
  if (saveError) return saveError;
  if (isDirty) return "Kaydedilmedi";
  if (!lastSaved) return "Güncel";
  const diff = Date.now() - new Date(lastSaved).getTime();
  if (diff < 60_000) return "Az önce kaydedildi";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} dk önce kaydedildi`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} sa önce kaydedildi`;
  return "Güncel";
}

function createIconButton(
  doc: Document,
  title: string,
  icon: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "wm-top-bar-btn-icon";
  button.title = title;
  button.setAttribute("aria-label", title);
  button.innerHTML = icon;
  button.addEventListener("click", onClick);
  return button;
}

function appendDivider(doc: Document, actions: HTMLElement): void {
  const divider = doc.createElement("span");
  divider.className = "wm-top-bar-divider";
  divider.setAttribute("aria-hidden", "true");
  actions.appendChild(divider);
}

export interface TopBarMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly config: ResolvedTopBar;
  readonly onSettings?: () => void;
  readonly onPreview?: () => void;
  readonly onViewportChange?: (preset: CanvasViewportPreset) => void;
  readonly onSave?: () => void;
  readonly onExport?: () => void;
  readonly onImport?: (file: File) => void;
  readonly onPageSelect?: (pageId: ID) => void;
  readonly onPublishToggle?: () => void;
  readonly onExitLayoutEdit?: () => void;
  readonly initialViewport?: CanvasViewportPreset;
}

export interface TopBarMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  setViewportActive(preset: CanvasViewportPreset): void;
  updateHistoryState(): void;
  updateLayoutModeBanner(layoutName?: string): void;
  destroy(): void;
}

export namespace TopBarController {
  export function mount(options: TopBarMountOptions): TopBarMountResult {
    const target = options.container;
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const shell = doc.createElement("div");
    shell.className = TOP_BAR_SHELL_CLASS;

    const root = doc.createElement("header");
    root.className = TOP_BAR_ROOT_CLASS;

    const left = doc.createElement("div");
    left.className = "wm-top-bar-left";

    const title = doc.createElement("span");
    title.className = "wm-top-bar-title";

    let pageSelect: HTMLSelectElement | undefined;
    if (options.config.showPageSelector) {
      pageSelect = doc.createElement("select");
      pageSelect.className = "wm-top-bar-page-select";
      pageSelect.title = "Sayfa seç";
      pageSelect.addEventListener("change", () => {
        const pageId = pageSelect!.value as ID;
        if (pageId) options.onPageSelect?.(pageId);
      });
      left.append(title, pageSelect);
    } else {
      left.appendChild(title);
    }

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
      btn.title = preset.title;
      btn.innerHTML = `${preset.icon}<span class="wm-top-bar-viewport-label">${preset.label}</span>`;
      btn.addEventListener("click", () => {
        setViewportActive(preset.id);
        options.onViewportChange?.(preset.id);
      });
      viewportGroup.appendChild(btn);
      viewportButtons.set(preset.id, btn);
    }

    const right = doc.createElement("div");
    right.className = "wm-top-bar-right";

    const status = doc.createElement("span");
    status.className = "wm-top-bar-status";

    const actions = doc.createElement("div");
    actions.className = "wm-top-bar-actions";

    let undoBtn: HTMLButtonElement | undefined;
    let redoBtn: HTMLButtonElement | undefined;
    let publishBtn: HTMLButtonElement | undefined;
    let importInput: HTMLInputElement | undefined;

    if (options.config.showUndoRedo) {
      undoBtn = createIconButton(doc, "Geri al (Ctrl+Z)", ICON_UNDO, () => {
        options.editor.undo();
      });
      redoBtn = createIconButton(doc, "Yinele (Ctrl+Y)", ICON_REDO, () => {
        options.editor.redo();
      });
      actions.append(undoBtn, redoBtn);
    }

    const projectActions: HTMLButtonElement[] = [];
    if (options.config.showSave) {
      projectActions.push(
        createIconButton(doc, "Kaydet (Ctrl+S)", ICON_SAVE, () => {
          options.onSave?.();
        }),
      );
    }
    if (options.config.showExport) {
      projectActions.push(
        createIconButton(doc, "Dışa aktar (Ctrl+Shift+S)", ICON_DOWNLOAD, () => {
          options.onExport?.();
        }),
      );
    }
    if (options.config.showImport) {
      importInput = doc.createElement("input");
      importInput.type = "file";
      importInput.accept = ".json,application/json";
      importInput.hidden = true;
      importInput.addEventListener("change", () => {
        const file = importInput?.files?.[0];
        if (file) options.onImport?.(file);
        importInput!.value = "";
      });
      projectActions.push(
        createIconButton(doc, "İçe aktar", ICON_UPLOAD, () => {
          importInput?.click();
        }),
      );
    }
    if (projectActions.length > 0) {
      if (actions.childElementCount > 0) appendDivider(doc, actions);
      for (const btn of projectActions) actions.appendChild(btn);
    }

    if (options.config.showPublishToggle) {
      if (actions.childElementCount > 0) appendDivider(doc, actions);
      publishBtn = createIconButton(doc, "Yayınla", ICON_PUBLISH, () => {
        options.onPublishToggle?.();
        refresh();
      });
      actions.appendChild(publishBtn);
    }

    const viewActions: HTMLButtonElement[] = [];
    if (options.config.showPreview) {
      viewActions.push(
        createIconButton(doc, "Önizle", ICON_PREVIEW, () => {
          options.onPreview?.();
        }),
      );
    }
    if (options.config.showSettings) {
      viewActions.push(
        createIconButton(doc, "Ayarlar", ICON_SETTINGS, () => {
          options.onSettings?.();
        }),
      );
    }
    if (viewActions.length > 0) {
      if (actions.childElementCount > 0) appendDivider(doc, actions);
      for (const btn of viewActions) actions.appendChild(btn);
    }

    right.append(status, actions);
    root.append(left, viewportGroup, right);

    const layoutBanner = doc.createElement("div");
    layoutBanner.className = "wm-top-bar-layout-banner";
    const layoutBannerText = doc.createElement("span");
    const layoutExitBtn = doc.createElement("button");
    layoutExitBtn.type = "button";
    layoutExitBtn.className = "wm-top-bar-layout-exit";
    layoutExitBtn.textContent = "Çık";
    layoutExitBtn.addEventListener("click", () => options.onExitLayoutEdit?.());
    layoutBanner.append(layoutBannerText, layoutExitBtn);

    shell.append(root, layoutBanner);
    if (importInput) shell.appendChild(importInput);
    target.appendChild(shell);

    setViewportActive(activeViewport);

    const updateHistoryState = () => {
      if (undoBtn) undoBtn.disabled = !options.editor.canUndo();
      if (redoBtn) redoBtn.disabled = !options.editor.canRedo();
    };

    const updateLayoutModeBanner = (layoutName?: string) => {
      if (layoutName) {
        layoutBannerText.textContent = `Layout düzenleniyor: ${layoutName}`;
        layoutBanner.classList.add("is-visible");
      } else {
        layoutBanner.classList.remove("is-visible");
        layoutBannerText.textContent = "";
      }
    };

    const refreshPageSelect = () => {
      if (!pageSelect) return;
      const pages = options.editor.getProject().pages ?? [];
      const current = options.editor.getState().currentPage;
      pageSelect.replaceChildren();
      for (const page of pages) {
        const option = doc.createElement("option");
        option.value = page.id;
        option.textContent = `${page.title} · ${page.route}`;
        if (page.id === current) option.selected = true;
        pageSelect.appendChild(option);
      }
      pageSelect.disabled = pages.length === 0;
    };

    const refresh = () => {
      const project = options.editor.getProject();
      const state = options.editor.getState();
      title.textContent = project.metadata.name;
      status.textContent = formatSaveStatus(
        state.isDirty,
        state.lastSaved,
        options.editor.getLastSaveError?.(),
      );
      refreshPageSelect();
      if (publishBtn) {
        const pageId = state.currentPage;
        const page = pageId
          ? project.pages?.find((entry) => entry.id === pageId)
          : undefined;
        const published = page?.published === true;
        publishBtn.classList.toggle("is-active", published);
        publishBtn.title = published ? "Yayından kaldır" : "Yayınla";
      }
      updateHistoryState();
    };

    refresh();

    return {
      root: shell,
      refresh,
      setViewportActive,
      updateHistoryState,
      updateLayoutModeBanner,
      destroy() {
        shell.remove();
      },
    };
  }
}

/** @deprecated wm-top-bar-btn sınıfı overlay'lerde kullanılmaya devam eder */
export const TOP_BAR_BTN_CLASS = "wm-top-bar-btn" as const;
