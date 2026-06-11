/**
 * @fileoverview Canvas öğelerini basılı tutup sürükleyerek yeniden sıralama
 * @module canvas/reorder
 */
import {
  BLOCK_DROPPABLE_ATTR,
  BLOCK_ELEMENT_ATTR,
} from "../../modules/block/index";
import type { ID } from "../../modules/common/index";
import type { ElementMovePosition } from "../editor/element-tree";
import type Editor from "../editor/editor.controllers";

export const CANVAS_REORDER_STYLES_ID = "wm-canvas-reorder-styles" as const;
export const CANVAS_DROP_INDICATOR_CLASS = "wm-canvas-drop-indicator" as const;
export const CANVAS_DRAGGING_CLASS = "wm-canvas-element-dragging" as const;

const DRAG_THRESHOLD_PX = 6;

const CANVAS_REORDER_CSS = `
.wm-element-selected:not(.wm-resize-mode-active) {
  cursor: grab;
}
.wm-element-selected:not(.wm-resize-mode-active):active {
  cursor: grabbing;
}
.${CANVAS_DRAGGING_CLASS} {
  opacity: 0.45;
}
.${CANVAS_DROP_INDICATOR_CLASS} {
  position: absolute;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--color-primary, #2563eb);
  border-radius: 2px;
  pointer-events: none;
  z-index: 40;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-primary, #2563eb) 35%, transparent);
}
`;

export interface CanvasReorderMountOptions {
  readonly canvas: HTMLElement;
  readonly editor: Editor;
  readonly isBlocked?: () => boolean;
  readonly isResizeModeActive?: () => boolean;
}

export interface CanvasReorderMountResult {
  readonly cleanup: () => void;
  isReordering(): boolean;
}

function ensureStyles(doc: Document): void {
  if (doc.getElementById(CANVAS_REORDER_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = CANVAS_REORDER_STYLES_ID;
  style.textContent = CANVAS_REORDER_CSS;
  doc.head.appendChild(style);
}

function isLayoutRootId(elementId: string): boolean {
  return /^lyt-.+-root$/.test(elementId);
}

function isFormControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function findElementNode(
  canvas: HTMLElement,
  clientX: number,
  clientY: number,
  excludeId?: string,
): HTMLElement | null {
  const nodes = canvas.querySelectorAll(`[${BLOCK_ELEMENT_ATTR}]`);
  let best: HTMLElement | null = null;
  let bestArea = Infinity;

  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    const id = node.getAttribute(BLOCK_ELEMENT_ATTR);
    if (!id || id === excludeId || isLayoutRootId(id)) continue;

    const rect = node.getBoundingClientRect();
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      const area = rect.width * rect.height;
      if (area < bestArea) {
        bestArea = area;
        best = node;
      }
    }
  }

  return best;
}

export function resolveCanvasDropPlacement(
  target: HTMLElement,
  clientY: number,
  draggedId?: string,
): { targetElementId: ID; position: ElementMovePosition } | null {
  const targetElementId = target.getAttribute(BLOCK_ELEMENT_ATTR);
  if (!targetElementId || targetElementId === draggedId) return null;
  if (isLayoutRootId(targetElementId)) return null;

  const rect = target.getBoundingClientRect();
  if (!rect.height) return null;

  const relativeY = (clientY - rect.top) / rect.height;
  const isDroppable = target.getAttribute(BLOCK_DROPPABLE_ATTR) === "true";

  if (isDroppable && relativeY > 0.28 && relativeY < 0.72) {
    return { targetElementId: targetElementId as ID, position: "inside" };
  }

  return {
    targetElementId: targetElementId as ID,
    position: relativeY < 0.5 ? "before" : "after",
  };
}

export namespace CanvasReorderController {
  export function mount(
    options: CanvasReorderMountOptions,
  ): CanvasReorderMountResult {
    const doc = options.canvas.ownerDocument;
    ensureStyles(doc);

    const canvas = options.canvas;
    let indicator: HTMLElement | null = null;
    let reordering = false;
    let pending:
      | {
          readonly elementId: ID;
          readonly element: HTMLElement;
          readonly startX: number;
          readonly startY: number;
        }
      | null = null;
    let lastPlacement:
      | { targetElementId: ID; position: ElementMovePosition }
      | null = null;

    const ensureIndicator = (): HTMLElement => {
      if (indicator?.isConnected) return indicator;
      indicator = doc.createElement("div");
      indicator.className = CANVAS_DROP_INDICATOR_CLASS;
      indicator.hidden = true;
      canvas.appendChild(indicator);
      return indicator;
    };

    const hideIndicator = () => {
      if (!indicator) return;
      indicator.hidden = true;
    };

    const showIndicator = (
      target: HTMLElement,
      position: ElementMovePosition,
    ) => {
      const layer = ensureIndicator();
      const canvasRect = canvas.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();

      if (position === "inside") {
        layer.style.top = `${targetRect.top - canvasRect.top + 6}px`;
        layer.style.left = `${targetRect.left - canvasRect.left + 8}px`;
        layer.style.right = `${canvasRect.right - targetRect.right + 8}px`;
        layer.hidden = false;
        return;
      }

      const y =
        position === "before"
          ? targetRect.top - canvasRect.top
          : targetRect.bottom - canvasRect.top;

      layer.style.top = `${y - 1}px`;
      layer.style.left = `${targetRect.left - canvasRect.left}px`;
      layer.style.right = `${canvasRect.right - targetRect.right}px`;
      layer.hidden = false;
    };

    const resetDrag = () => {
      pending?.element.classList.remove(CANVAS_DRAGGING_CLASS);
      pending = null;
      lastPlacement = null;
      reordering = false;
      hideIndicator();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (options.isBlocked?.() || options.isResizeModeActive?.()) return;
      if (!(event.target instanceof HTMLElement)) return;
      if (event.target.closest(".wm-canvas-resize-handle")) return;
      if (isFormControl(event.target)) return;

      const selectedId = options.editor.getState().selectedElement;
      if (!selectedId) return;

      const selectedEl = canvas.querySelector(
        `[${BLOCK_ELEMENT_ATTR}="${selectedId}"]`,
      );
      if (!(selectedEl instanceof HTMLElement)) return;
      if (!selectedEl.contains(event.target) && selectedEl !== event.target) {
        return;
      }

      pending = {
        elementId: selectedId,
        element: selectedEl,
        startX: event.clientX,
        startY: event.clientY,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pending) return;

      const distance = Math.hypot(
        event.clientX - pending.startX,
        event.clientY - pending.startY,
      );

      if (!reordering) {
        if (distance < DRAG_THRESHOLD_PX) return;
        reordering = true;
        pending.element.classList.add(CANVAS_DRAGGING_CLASS);
      }

      event.preventDefault();

      const target = findElementNode(
        canvas,
        event.clientX,
        event.clientY,
        pending.elementId,
      );
      if (!target) {
        hideIndicator();
        lastPlacement = null;
        return;
      }

      const placement = resolveCanvasDropPlacement(
        target,
        event.clientY,
        pending.elementId,
      );
      if (!placement) {
        hideIndicator();
        lastPlacement = null;
        return;
      }

      lastPlacement = placement;
      showIndicator(target, placement.position);
    };

    const onPointerUp = () => {
      if (!pending) return;

      if (reordering && lastPlacement) {
        options.editor.moveElement(
          pending.elementId,
          lastPlacement.targetElementId,
          lastPlacement.position,
        );
      }

      resetDrag();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    doc.addEventListener("pointermove", onPointerMove);
    doc.addEventListener("pointerup", onPointerUp);
    doc.addEventListener("pointercancel", onPointerUp);

    return {
      cleanup: () => {
        resetDrag();
        indicator?.remove();
        indicator = null;
        canvas.removeEventListener("pointerdown", onPointerDown);
        doc.removeEventListener("pointermove", onPointerMove);
        doc.removeEventListener("pointerup", onPointerUp);
        doc.removeEventListener("pointercancel", onPointerUp);
      },
      isReordering: () => reordering,
    };
  }
}
