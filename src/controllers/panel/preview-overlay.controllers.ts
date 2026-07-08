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
import { stripEditorChromeFromDom } from "../editor/element-clone.helpers";

const ICON_PREVIEW = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.75 8s2.25-4.25 6.25-4.25S14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><circle cx="8" cy="8" r="1.75" fill="none" stroke="currentColor" stroke-width="1.15"/></svg>`;

export interface PreviewOverlayHost {
  getProject(): Readonly<ProjectSchema>;
  getCanvasViewport(): CanvasViewportPreset;
  getPageCanvasContent(pageId: ID): readonly HTMLElementTypes[];
  applyPreviewBindings(doc: Document, pageId: ID, container: HTMLElement): Promise<void>;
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

    const overlay = doc.createElement("div");
    overlay.className = "wm-preview-overlay wm-theme-scope";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Sayfa önizleme");

    const exitBtn = doc.createElement("button");
    exitBtn.type = "button";
    exitBtn.className = "wm-preview-exit-btn";
    exitBtn.title = "Düzenlemeye dön";
    exitBtn.setAttribute("aria-label", "Düzenlemeye dön");
    exitBtn.innerHTML = ICON_PREVIEW;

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

    const renderPreviewForPage = (targetPageId: ID) => {
      const pages = host.getProject().pages ?? [];
      const targetPage = pages.find((p) => p.id === targetPageId);
      if (!targetPage) return;

      inner.replaceChildren();

      const pageContent = host.getPageCanvasContent(targetPageId);
      JsonConverter.renderAll(pageContent, inner);
      stripEditorChromeFromDom(inner);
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
      void host.applyPreviewBindings(previewDoc, targetPageId, inner).then(() => {
        stripEditorChromeFromDom(inner);
      });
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

    exitBtn.addEventListener("click", close);

    overlay.append(exitBtn, deviceShell);
    root.appendChild(overlay);
    doc.addEventListener("keydown", onKeyDown);

    applyDeviceWidth();
    renderPreviewForPage(initialPageId);

    window.requestAnimationFrame(() => exitBtn.focus());

    return { close };
  }
}
