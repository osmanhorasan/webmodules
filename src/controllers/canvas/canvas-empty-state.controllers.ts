/**
 * @fileoverview Canvas boş durum overlay
 * @module canvas/empty-state
 */
import type Editor from "../editor/editor.controllers";
import { EmptyStateController } from "../ui/empty-state.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

const ICON_BLOCKS = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 17h8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;

export interface CanvasEmptyStateMountResult {
  refresh(): void;
  destroy(): void;
}

export namespace CanvasEmptyStateController {
  export function mount(
    canvasHost: HTMLElement,
    editor: Editor,
  ): CanvasEmptyStateMountResult {
    const doc = canvasHost.ownerDocument;
    ensureWebmodulesStyles(doc);

    const overlay = doc.createElement("div");
    overlay.className = "wm-canvas-empty-overlay";
    overlay.hidden = true;

    canvasHost.style.position = canvasHost.style.position || "relative";
    canvasHost.appendChild(overlay);

    let emptyRoot: HTMLElement | undefined;

    const render = () => {
      overlay.replaceChildren();
      emptyRoot = undefined;

      const pageId = editor.getState().currentPage;
      if (!pageId || editor.getState().componentEditMode || editor.getState().layoutEditMode) {
        overlay.hidden = true;
        overlay.style.display = "none";
        return;
      }

      const page = editor.getProject().pages?.find((entry) => entry.id === pageId);
      const hasContent = Boolean(page?.content?.length);
      if (hasContent) {
        overlay.hidden = true;
        overlay.style.display = "none";
        return;
      }

      overlay.hidden = false;
      overlay.style.display = "flex";
      emptyRoot = EmptyStateController.mount(overlay, {
        icon: ICON_BLOCKS,
        title: "Sayfa boş",
        description:
          "Sol panelden blok sürükleyin veya hızlı ekleme ile başlayın. API verisi için önce API panelinden endpoint tanımlayın.",
        actions: [
          {
            label: "2 Sütun ekle",
            primary: true,
            onClick: () => editor.insertBlock("block-col-2-50-50"),
          },
          {
            label: "Başlık ekle",
            onClick: () => editor.insertBlock("block-h1"),
          },
        ],
      });
    };

    render();

    return {
      refresh: render,
      destroy() {
        overlay.remove();
      },
    };
  }
}
