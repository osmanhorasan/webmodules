/**
 * @fileoverview DOM drag-drop bridge — palette → canvas
 * @module dragdrop/dom
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  BLOCK_DROPPABLE_ATTR,
  BLOCK_ELEMENT_ATTR,
} from "../../modules/block/index";
import { WM_ELEMENT_DRAG_TYPE } from "../../modules/dragdrop/dragdrop.types";
import type { ElementMovePosition } from "../editor/element-tree";
import { resolveCanvasDropPlacement } from "../canvas/canvas-reorder.controllers";

export { WM_ELEMENT_DRAG_TYPE };
export const CANVAS_DROP_ZONE_ID = "canvas-root" as const;
export const CANVAS_DROP_ACTIVE_CLASS = "wm-canvas-drop-active" as const;
export const CANVAS_NESTED_DROP_CLASS = "wm-canvas-nested-drop" as const;
export const DRAGDROP_DOM_STYLES_ID = "wm-dragdrop-dom-styles" as const;

const DRAGDROP_DOM_CSS = `
.${CANVAS_DROP_ACTIVE_CLASS} {
  outline: 2px dashed var(--color-primary, #6366f1);
  outline-offset: -4px;
  background: color-mix(in srgb, var(--color-primary, #6366f1) 8%, transparent);
}
.${CANVAS_NESTED_DROP_CLASS} {
  outline: 2px solid var(--color-primary, #6366f1);
  outline-offset: -2px;
  background: color-mix(in srgb, var(--color-primary, #6366f1) 6%, transparent);
}
`;

export interface DragDropDomHandlers {
  readonly onDrop: (payload: {
    dropZoneId: ID;
    targetIndex?: number;
    targetElementId?: ID;
    targetPath?: string;
    position?: ElementMovePosition;
    draggedElementId?: ID;
  }) => void;
  readonly onDragOver?: (payload: {
    dropZoneId: ID;
    targetElementId?: ID;
    isValid: boolean;
  }) => void;
}

export interface DragDropDomMountOptions {
  readonly canvas: HTMLElement;
  readonly dropZoneId?: ID;
  readonly allowNested?: boolean;
  readonly handlers: DragDropDomHandlers;
}

export interface DragDropDomMountResult {
  readonly cleanup: () => void;
}

function ensureDragDropStyles(doc: Document): void {
  if (doc.getElementById(DRAGDROP_DOM_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = DRAGDROP_DOM_STYLES_ID;
  style.textContent = DRAGDROP_DOM_CSS;
  doc.head.appendChild(style);
}

function findDroppableTarget(
  canvas: HTMLElement,
  clientX: number,
  clientY: number,
  excludeElementId?: string,
): HTMLElement | null {
  const elements = canvas.querySelectorAll(`[${BLOCK_ELEMENT_ATTR}]`);
  let best: HTMLElement | null = null;
  let bestArea = Infinity;

  for (const el of elements) {
    if (!(el instanceof HTMLElement)) continue;
    const elementId = el.getAttribute(BLOCK_ELEMENT_ATTR);
    if (!elementId || elementId === excludeElementId) continue;
    if (/^lyt-.+-root$/.test(elementId)) continue;

    const rect = el.getBoundingClientRect();
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      const area = rect.width * rect.height;
      if (area < bestArea) {
        bestArea = area;
        best = el;
      }
    }
  }

  return best;
}

function readDraggedElementId(event: DragEvent): ID | undefined {
  const fromCustom = event.dataTransfer?.getData(WM_ELEMENT_DRAG_TYPE);
  if (fromCustom) return fromCustom as ID;
  return undefined;
}

export namespace DragDropDomBridge {
  export function mount(options: DragDropDomMountOptions): DragDropDomMountResult {
    const doc = options.canvas.ownerDocument;
    ensureDragDropStyles(doc);

    const dropZoneId = options.dropZoneId ?? CANVAS_DROP_ZONE_ID;
    const canvas = options.canvas;
    let activeNested: HTMLElement | null = null;

    const clearHighlights = () => {
      canvas.classList.remove(CANVAS_DROP_ACTIVE_CLASS);
      activeNested?.classList.remove(CANVAS_NESTED_DROP_CLASS);
      activeNested = null;
    };

    const onDragOver = (event: DragEvent) => {
      event.preventDefault();
      const draggedElementId = readDraggedElementId(event);

      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = draggedElementId ? "move" : "copy";
      }

      if (options.allowNested) {
        const target = findDroppableTarget(
          canvas,
          event.clientX,
          event.clientY,
          draggedElementId,
        );
        if (target !== activeNested) {
          activeNested?.classList.remove(CANVAS_NESTED_DROP_CLASS);
          activeNested = target;
          activeNested?.classList.add(CANVAS_NESTED_DROP_CLASS);
        }
        canvas.classList.remove(CANVAS_DROP_ACTIVE_CLASS);

        options.handlers.onDragOver?.({
          dropZoneId,
          targetElementId: target?.getAttribute(BLOCK_ELEMENT_ATTR) ?? undefined,
          isValid: true,
        });
        return;
      }

      canvas.classList.add(CANVAS_DROP_ACTIVE_CLASS);
      options.handlers.onDragOver?.({ dropZoneId, isValid: true });
    };

    const onDragLeave = (event: DragEvent) => {
      if (!canvas.contains(event.relatedTarget as Node)) {
        clearHighlights();
      }
    };

    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      clearHighlights();

      let targetElementId: ID | undefined;
      let targetPath: string | undefined;
      let position: ElementMovePosition | undefined;
      const draggedElementId = readDraggedElementId(event);

      if (options.allowNested) {
        const target = findDroppableTarget(
          canvas,
          event.clientX,
          event.clientY,
          draggedElementId,
        );
        targetElementId = target?.getAttribute(BLOCK_ELEMENT_ATTR) ?? undefined;
        if (targetElementId) {
          targetPath = targetElementId;
        }
        if (target && draggedElementId) {
          position = resolveCanvasDropPlacement(
            target,
            event.clientY,
            draggedElementId,
          )?.position;
        }
      }

      options.handlers.onDrop({
        dropZoneId,
        targetElementId,
        targetPath,
        position,
        draggedElementId,
      });
    };

    canvas.addEventListener("dragover", onDragOver);
    canvas.addEventListener("dragleave", onDragLeave);
    canvas.addEventListener("drop", onDrop);

    return {
      cleanup: () => {
        clearHighlights();
        canvas.removeEventListener("dragover", onDragOver);
        canvas.removeEventListener("dragleave", onDragLeave);
        canvas.removeEventListener("drop", onDrop);
      },
    };
  }

  export function setDragPayload(
    event: DragEvent,
    blockId: ID,
    element?: HTMLElementTypes,
  ): void {
    event.dataTransfer?.setData("text/plain", blockId);
    if (element) {
      event.dataTransfer?.setData(
        "application/x-wm-block",
        JSON.stringify({ blockId, tag: element.tag }),
      );
    }
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "copy";
    }
  }
}
