/**
 * @fileoverview Editör üst bar
 * @module panel/top-bar
 */
import type { ID } from "../../modules/common/index";
import type Editor from "../editor/editor.controllers";
import type { ResolvedTopBar } from "../../modules/editor/editor.types";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { CANVAS_VIEWPORT_WIDTHS } from "../canvas/canvas-viewport.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { getMessages } from "../../i18n";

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
const ICON_CODE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 5 2.75 8 5.5 11M10.5 5 13.25 8 10.5 11M9 4 7 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_SETTINGS = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="1.75" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M8 1.75v1.35M8 12.9v1.35M1.75 8h1.35M12.9 8h1.35M3.6 3.6l.95.95M11.45 11.45l.95.95M3.6 12.4l.95-.95M11.45 4.55l.95-.95" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`;
const ICON_PUBLISH = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5l1.6 4.9h5.2l-4.2 3.05 1.6 4.9L8 12.3l-3.8 2.65 1.6-4.9-4.2-3.05h5.2L8 2.5z" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/></svg>`;
const ICON_MOBILE = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="12.25" r="0.55" fill="currentColor"/></svg>`;
const ICON_TABLET = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.5" width="10" height="11" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="11.75" r="0.55" fill="currentColor"/></svg>`;
const ICON_DESKTOP = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M6 13.5h4M8 11v2.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const VIEWPORT_PRESETS: readonly {
  readonly id: CanvasViewportPreset;
  readonly title: string;
  readonly icon: string;
}[] = [
  { id: "mobile", title: `Mobil (${CANVAS_VIEWPORT_WIDTHS.mobile}px)`, icon: ICON_MOBILE },
  { id: "tablet", title: `Tablet (${CANVAS_VIEWPORT_WIDTHS.tablet}px)`, icon: ICON_TABLET },
  { id: "full", title: "Web (tam genişlik)", icon: ICON_DESKTOP },
];

function formatSaveStatus(
  isDirty: boolean,
  lastSaved?: string,
  saveError?: string,
): string {
  const t = getMessages().topBar;
  if (saveError) return saveError;
  if (isDirty) return t.statusDirty;
  if (!lastSaved) return t.statusCurrent;
  const diff = Date.now() - new Date(lastSaved).getTime();
  if (diff < 60_000) return t.statusJustSaved;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return t.statusMinutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t.statusHoursAgo(hours);
  return t.statusCurrent;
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
  readonly onExportStaticSite?: () => void;
  readonly onExportStaticSiteWithApi?: () => void;
  readonly onExportStaticSitePublished?: () => void;
  readonly onExportUiKit?: () => void;
  readonly onImport?: (file: File) => void;
  readonly onPageSelect?: (pageId: ID) => void;
  readonly onPublishToggle?: () => void;
  readonly onExitLayoutEdit?: () => void;
  readonly onExitComponentEdit?: () => void;
  readonly onCodeEditorToggle?: () => void;
  readonly initialViewport?: CanvasViewportPreset;
}

export interface TopBarMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  setViewportActive(preset: CanvasViewportPreset): void;
  updateHistoryState(): void;
  updateLayoutModeBanner(layoutName?: string, componentName?: string): void;
  setCodeEditorActive(active: boolean): void;
  destroy(): void;
}

export namespace TopBarController {
  export function mount(options: TopBarMountOptions): TopBarMountResult {
    const target = options.container;
    const doc = target.ownerDocument;
    ensureWebmodulesStyles(doc);
    const t = getMessages().topBar;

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
      pageSelect.title = t.pageSelect;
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
    viewportGroup.setAttribute("aria-label", t.viewportWidth);

    const viewportButtons = new Map<CanvasViewportPreset, HTMLButtonElement>();
    let activeViewport = options.initialViewport ?? "full";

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
      btn.setAttribute("aria-label", preset.title);
      btn.innerHTML = preset.icon;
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
      undoBtn = createIconButton(doc, t.undo, ICON_UNDO, () => {
        options.editor.undo();
      });
      redoBtn = createIconButton(doc, t.redo, ICON_REDO, () => {
        options.editor.redo();
      });
      actions.append(undoBtn, redoBtn);
    }

    const projectActions: HTMLElement[] = [];
    if (options.config.showSave) {
      projectActions.push(
        createIconButton(doc, t.save, ICON_SAVE, () => {
          options.onSave?.();
        }),
      );
    }
    if (options.config.showExport) {
      const exportMenuBtn = createIconButton(doc, t.export, ICON_DOWNLOAD, () => {
        exportMenu.hidden = !exportMenu.hidden;
      });
      const exportMenu = doc.createElement("div");
      exportMenu.className = "wm-top-bar-export-menu";
      exportMenu.hidden = true;

      const addExportItem = (label: string, onClick: () => void) => {
        const item = doc.createElement("button");
        item.type = "button";
        item.className = "wm-top-bar-export-item";
        item.textContent = label;
        item.addEventListener("click", () => {
          exportMenu.hidden = true;
          onClick();
        });
        exportMenu.appendChild(item);
      };

      addExportItem(t.exportJson, () => options.onExport?.());
      if (options.onExportStaticSite) {
        addExportItem(t.exportZip, () => options.onExportStaticSite?.());
      }
      if (options.onExportStaticSitePublished) {
        addExportItem(t.exportZipPublished, () =>
          options.onExportStaticSitePublished?.(),
        );
      }
      if (options.onExportStaticSiteWithApi) {
        addExportItem(t.exportZipLive, () => options.onExportStaticSiteWithApi?.());
      }
      if (options.onExportUiKit) {
        addExportItem(t.exportUiKit, () => options.onExportUiKit?.());
      }

      const exportWrap = doc.createElement("div");
      exportWrap.className = "wm-top-bar-export-wrap";
      exportWrap.append(exportMenuBtn, exportMenu);
      doc.addEventListener("click", (event) => {
        if (!(event.target instanceof Node) || !exportWrap.contains(event.target)) {
          exportMenu.hidden = true;
        }
      });
      projectActions.push(exportWrap);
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
        createIconButton(doc, t.import, ICON_UPLOAD, () => {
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
      publishBtn = createIconButton(doc, t.publish, ICON_PUBLISH, () => {
        options.onPublishToggle?.();
        refresh();
      });
      actions.appendChild(publishBtn);
    }

    const viewActions: HTMLButtonElement[] = [];
    let codeBtn: HTMLButtonElement | undefined;
    if (options.config.showCodeEditor) {
      codeBtn = createIconButton(doc, t.codeEditor, ICON_CODE, () => {
        options.onCodeEditorToggle?.();
      });
      codeBtn.classList.add("wm-top-bar-code-btn");
      viewActions.push(codeBtn);
    }

    if (options.config.showPreview) {
      viewActions.push(
        createIconButton(doc, t.preview, ICON_PREVIEW, () => {
          options.onPreview?.();
        }),
      );
    }
    if (options.config.showSettings) {
      viewActions.push(
        createIconButton(doc, t.settings, ICON_SETTINGS, () => {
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
    layoutExitBtn.addEventListener("click", () => {
      const state = options.editor.getState();
      if (state.componentEditMode) {
        options.onExitComponentEdit?.();
        return;
      }
      options.onExitLayoutEdit?.();
    });
    layoutBanner.append(layoutBannerText, layoutExitBtn);

    shell.append(root, layoutBanner);
    if (importInput) shell.appendChild(importInput);
    target.appendChild(shell);

    setViewportActive(activeViewport);

    const updateHistoryState = () => {
      if (undoBtn) undoBtn.disabled = !options.editor.canUndo();
      if (redoBtn) redoBtn.disabled = !options.editor.canRedo();
    };

    const updateLayoutModeBanner = (layoutName?: string, componentName?: string) => {
      if (componentName) {
        layoutBannerText.textContent = `Component düzenleniyor: ${componentName} — Blokları soldan ekleyin veya kod editörünü açın`;
        layoutBanner.classList.add("is-visible");
        return;
      }
      if (layoutName) {
        layoutBannerText.textContent = `Layout düzenleniyor: ${layoutName} — Blokları soldan ekleyin veya kod editörünü açın`;
        layoutBanner.classList.add("is-visible");
        return;
      }
      layoutBanner.classList.remove("is-visible");
      layoutBannerText.textContent = "";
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
        const labels = getMessages().topBar;
        publishBtn.title = published ? labels.unpublish : labels.publish;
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
      setCodeEditorActive(active: boolean) {
        codeBtn?.classList.toggle("is-active", active);
        if (codeBtn) {
          const labels = getMessages().topBar;
          codeBtn.title = active ? labels.codeEditor : labels.codeEditor;
        }
      },
      destroy() {
        shell.remove();
      },
    };
  }
}

/** @deprecated wm-top-bar-btn sınıfı overlay'lerde kullanılmaya devam eder */
export const TOP_BAR_BTN_CLASS = "wm-top-bar-btn" as const;
