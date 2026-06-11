/**
 * @fileoverview Canvas element seçimi ve klavye silme
 * @module canvas/selection
 */
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type Editor from "../editor/editor.controllers";

export const CANVAS_SELECTION_STYLES_ID = "wm-canvas-selection-styles" as const;
export const CANVAS_ELEMENT_SELECTED_CLASS = "wm-element-selected" as const;

const CANVAS_SELECTION_CSS = `
.${CANVAS_ELEMENT_SELECTED_CLASS} {
  outline: 2px solid var(--color-primary, #2563eb) !important;
  outline-offset: 2px;
}
`;

export interface CanvasSelectionMountOptions {
  readonly canvas: HTMLElement;
  readonly editor: Editor;
  readonly isInteractionBlocked?: () => boolean;
  readonly onEscape?: () => boolean;
}

export interface CanvasSelectionMountResult {
  readonly cleanup: () => void;
  refreshHighlight(): void;
}

function ensureStyles(doc: Document): void {
  if (doc.getElementById(CANVAS_SELECTION_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = CANVAS_SELECTION_STYLES_ID;
  style.textContent = CANVAS_SELECTION_CSS;
  doc.head.appendChild(style);
}

function isFormControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
}

export namespace CanvasSelectionController {
  export function mount(
    options: CanvasSelectionMountOptions,
  ): CanvasSelectionMountResult {
    const doc = options.canvas.ownerDocument;
    ensureStyles(doc);

    const canvas = options.canvas;
    let highlighted: HTMLElement | null = null;

    const clearHighlight = () => {
      highlighted?.classList.remove(CANVAS_ELEMENT_SELECTED_CLASS);
      highlighted = null;
    };

    const applyHighlight = (elementId: string) => {
      clearHighlight();
      const el = canvas.querySelector(
        `[${BLOCK_ELEMENT_ATTR}="${elementId}"]`,
      );
      if (el instanceof HTMLElement) {
        highlighted = el;
        highlighted.classList.add(CANVAS_ELEMENT_SELECTED_CLASS);
      }
    };

    const refreshHighlight = () => {
      const selectedId = options.editor.getState().selectedElement;
      if (!selectedId) {
        clearHighlight();
        return;
      }
      applyHighlight(selectedId);
    };

    const onCanvasClick = (event: MouseEvent) => {
      if (options.isInteractionBlocked?.()) return;

      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        options.editor.selectElement(null);
        clearHighlight();
        return;
      }

      if (target.closest(".wm-canvas-resize-handle")) {
        return;
      }

      const elementNode = target.closest(`[${BLOCK_ELEMENT_ATTR}]`);
      if (!(elementNode instanceof HTMLElement) || !canvas.contains(elementNode)) {
        options.editor.selectElement(null);
        clearHighlight();
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const elementId = elementNode.getAttribute(BLOCK_ELEMENT_ATTR);
      if (!elementId) return;

      options.editor.selectElement(elementId);
      applyHighlight(elementId);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isFormControl(event.target)) return;

      if (event.key === "Escape") {
        if (options.onEscape?.()) return;
        options.editor.selectElement(null);
        clearHighlight();
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        const selected = options.editor.getState().selectedElement;
        if (!selected) return;
        event.preventDefault();
        options.editor.deleteElement();
        clearHighlight();
      }
    };

    canvas.addEventListener("click", onCanvasClick);
    doc.addEventListener("keydown", onKeyDown);

    return {
      cleanup: () => {
        clearHighlight();
        canvas.removeEventListener("click", onCanvasClick);
        doc.removeEventListener("keydown", onKeyDown);
      },
      refreshHighlight,
    };
  }
}
