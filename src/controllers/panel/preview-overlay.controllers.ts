/**
 * @fileoverview Tam ekran sayfa önizleme overlay
 * @module panel/preview-overlay
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import JsonConverter from "../common/bundle";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";
import {
  CANVAS_VIEWPORT_WIDTHS,
  type CanvasViewportPreset,
} from "../canvas/canvas-viewport.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export interface PreviewOverlayHost {
  getProject(): Readonly<ProjectSchema>;
  getCanvasViewport(): CanvasViewportPreset;
  getPageCanvasContent(pageId: ID): readonly HTMLElementTypes[];
  applyPreviewBindings(doc: Document, pageId: ID): Promise<void>;
  openPreviewInNewTab(): void;
}

export interface PreviewOverlayCloseHandle {
  close(): void;
}

export namespace PreviewOverlayController {
  export function open(
    root: HTMLElement,
    host: PreviewOverlayHost,
    initialPageId: ID,
  ): PreviewOverlayCloseHandle {
    const doc = root.ownerDocument;
    ensureWebmodulesStyles(doc);

    const preset = host.getCanvasViewport();
    const history: ID[] = [initialPageId];
    let historyIndex = 0;

    const overlay = doc.createElement("div");
    overlay.className = "wm-preview-overlay wm-theme-scope";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Sayfa önizleme");

    const bar = doc.createElement("div");
    bar.className = "wm-preview-bar";

    const titleSpan = doc.createElement("span");
    bar.appendChild(titleSpan);

    const barActions = doc.createElement("div");
    barActions.className = "wm-preview-bar-actions";

    const backBtn = doc.createElement("button");
    backBtn.type = "button";
    backBtn.className = "wm-top-bar-btn wm-preview-nav-btn";
    backBtn.title = "Önceki sayfa";
    backBtn.setAttribute("aria-label", "Önceki sayfa");
    backBtn.textContent = "◀";

    const forwardBtn = doc.createElement("button");
    forwardBtn.type = "button";
    forwardBtn.className = "wm-top-bar-btn wm-preview-nav-btn";
    forwardBtn.title = "Sonraki sayfa";
    forwardBtn.setAttribute("aria-label", "Sonraki sayfa");
    forwardBtn.textContent = "▶";

    const pageSelect = doc.createElement("select");
    pageSelect.className = "wm-preview-page-select";
    pageSelect.setAttribute("aria-label", "Önizlenecek sayfa");

    const newTabBtn = doc.createElement("button");
    newTabBtn.type = "button";
    newTabBtn.className = "wm-top-bar-btn";
    newTabBtn.textContent = "Yeni sekmede aç";

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "wm-top-bar-btn";
    closeBtn.textContent = "Kapat";

    const deviceShell = doc.createElement("div");
    deviceShell.className = "wm-preview-device-shell";

    const deviceFrame = doc.createElement("div");
    deviceFrame.className = "wm-preview-device-frame";

    const frame = doc.createElement("div");
    frame.className = "wm-preview-frame";

    const inner = doc.createElement("div");
    inner.className = "wm-preview-inner wm-theme-scope";

    frame.appendChild(inner);
    deviceFrame.appendChild(frame);
    deviceShell.appendChild(deviceFrame);

    const pages = host.getProject().pages ?? [];

    const syncPageSelectOptions = (activeId: ID) => {
      pageSelect.replaceChildren();
      for (const entry of pages) {
        const option = doc.createElement("option");
        option.value = String(entry.id);
        option.textContent = entry.title;
        option.selected = entry.id === activeId;
        pageSelect.appendChild(option);
      }
    };

    const applyDeviceWidth = () => {
      const width = CANVAS_VIEWPORT_WIDTHS[preset];
      if (width === null) {
        deviceFrame.style.width = "100%";
        deviceFrame.style.maxWidth = "100%";
        deviceFrame.dataset.device = "full";
      } else {
        deviceFrame.style.width = `${width}px`;
        deviceFrame.style.maxWidth = `${width}px`;
        deviceFrame.dataset.device = preset;
      }
    };

    const updateNavButtons = () => {
      backBtn.disabled = historyIndex <= 0;
      forwardBtn.disabled = historyIndex >= history.length - 1;
    };

    const renderPreviewForPage = (targetPageId: ID) => {
      const targetPage = pages.find((p) => p.id === targetPageId);
      if (!targetPage) return;

      titleSpan.innerHTML = `<strong>Önizleme:</strong> ${targetPage.title} · ${preset}`;
      inner.replaceChildren();

      const pageContent = host.getPageCanvasContent(targetPageId);
      JsonConverter.renderAll(pageContent, inner);
      const previewDoc = inner.ownerDocument;
      StylesheetRuntimeController.applyRuntimeStyles(previewDoc, host.getProject(), {
        pageId: targetPageId,
        pageContent,
        useCanvasViewportQueries: true,
      });
      ScriptRuntimeController.applyRuntimeScripts(previewDoc, host.getProject(), {
        pageId: targetPageId,
        pageContent,
      });
      void host.applyPreviewBindings(previewDoc, targetPageId);
    };

    const showPage = (targetPageId: ID, pushHistory: boolean) => {
      if (pushHistory) {
        history.splice(historyIndex + 1);
        history.push(targetPageId);
        historyIndex = history.length - 1;
      }
      syncPageSelectOptions(targetPageId);
      updateNavButtons();
      renderPreviewForPage(targetPageId);
    };

    const close = () => {
      overlay.remove();
      doc.removeEventListener("keydown", onKeyDown);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };

    backBtn.addEventListener("click", () => {
      if (historyIndex <= 0) return;
      historyIndex -= 1;
      const pageId = history[historyIndex]!;
      syncPageSelectOptions(pageId);
      updateNavButtons();
      renderPreviewForPage(pageId);
    });

    forwardBtn.addEventListener("click", () => {
      if (historyIndex >= history.length - 1) return;
      historyIndex += 1;
      const pageId = history[historyIndex]!;
      syncPageSelectOptions(pageId);
      updateNavButtons();
      renderPreviewForPage(pageId);
    });

    pageSelect.addEventListener("change", () => {
      showPage(pageSelect.value as ID, true);
    });

    newTabBtn.addEventListener("click", () => host.openPreviewInNewTab());
    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });

    barActions.append(backBtn, forwardBtn, pageSelect, newTabBtn, closeBtn);
    bar.appendChild(barActions);
    overlay.append(bar, deviceShell);
    root.appendChild(overlay);
    doc.addEventListener("keydown", onKeyDown);

    applyDeviceWidth();
    syncPageSelectOptions(initialPageId);
    updateNavButtons();
    renderPreviewForPage(initialPageId);

    window.requestAnimationFrame(() => closeBtn.focus());

    return { close };
  }
}
