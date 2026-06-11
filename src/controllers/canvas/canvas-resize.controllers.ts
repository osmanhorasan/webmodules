/**
 * @fileoverview Canvas seçili element kenar ve köşe resize tutamaçları (çift tıkla açılır)
 * @module canvas/resize
 */
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type Editor from "../editor/editor.controllers";
import {
  applyElementBox,
  buildSizeStylePatch,
  computeResizedBox,
  readElementBox,
  resolveStartAspectRatio,
  type ResizeHandle,
  type ResizeSession,
} from "./element-box.helpers";

export const CANVAS_RESIZE_STYLES_ID = "wm-canvas-resize-styles" as const;
export const CANVAS_RESIZE_LAYER_CLASS = "wm-canvas-resize-layer" as const;
export const CANVAS_RESIZE_BOX_CLASS = "wm-canvas-resize-box" as const;
export const CANVAS_RESIZE_HANDLE_CLASS = "wm-canvas-resize-handle" as const;
export const CANVAS_RESIZE_MODE_CLASS = "wm-resize-mode-active" as const;

const HANDLES: readonly ResizeHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

const HANDLE_LABEL: Record<ResizeHandle, string> = {
  n: "Üst kenardan yeniden boyutlandır",
  s: "Alt kenardan yeniden boyutlandır",
  e: "Sağ kenardan yeniden boyutlandır",
  w: "Sol kenardan yeniden boyutlandır",
  nw: "Sol üst köşeden yeniden boyutlandır",
  ne: "Sağ üst köşeden yeniden boyutlandır",
  sw: "Sol alt köşeden yeniden boyutlandır",
  se: "Sağ alt köşeden yeniden boyutlandır",
};

const CURSOR_BY_HANDLE: Record<ResizeHandle, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  nw: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  se: "nwse-resize",
};

const CANVAS_RESIZE_CSS = `
.${CANVAS_RESIZE_LAYER_CLASS} {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 30;
  overflow: visible;
}
.${CANVAS_RESIZE_BOX_CLASS} {
  position: absolute;
  box-sizing: border-box;
  border: 1px dashed var(--color-primary, #2563eb);
  pointer-events: none;
}
.${CANVAS_RESIZE_HANDLE_CLASS} {
  position: absolute;
  background: var(--color-background, #fff);
  border: 2px solid var(--color-primary, #2563eb);
  border-radius: 3px;
  pointer-events: auto;
  box-sizing: border-box;
  padding: 0;
  transform: translate(-50%, -50%);
}
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="n"],
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="s"] {
  width: 28px;
  height: 8px;
}
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="e"],
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="w"] {
  width: 8px;
  height: 28px;
}
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="nw"],
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="ne"],
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="sw"],
.${CANVAS_RESIZE_HANDLE_CLASS}[data-handle="se"] {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}
`;

export interface CanvasResizeMountOptions {
  readonly canvas: HTMLElement;
  readonly editor: Editor;
  readonly isBlocked?: () => boolean;
}

export interface CanvasResizeMountResult {
  readonly cleanup: () => void;
  refresh(): void;
  isResizing(): boolean;
  isResizeModeActive(): boolean;
  enterResizeMode(): void;
  exitResizeMode(): void;
}

function ensureStyles(doc: Document): void {
  if (doc.getElementById(CANVAS_RESIZE_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = CANVAS_RESIZE_STYLES_ID;
  style.textContent = CANVAS_RESIZE_CSS;
  doc.head.appendChild(style);
}

function relativeRect(canvas: HTMLElement, target: HTMLElement): DOMRect {
  const canvasRect = canvas.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  return new DOMRect(
    targetRect.left - canvasRect.left,
    targetRect.top - canvasRect.top,
    targetRect.width,
    targetRect.height,
  );
}

function handlePosition(handle: ResizeHandle): { left: string; top: string } {
  const x = handle.includes("w") ? "0" : handle.includes("e") ? "100%" : "50%";
  const y = handle.includes("n") ? "0" : handle.includes("s") ? "100%" : "50%";
  return { left: x, top: y };
}

export namespace CanvasResizeController {
  export function mount(
    options: CanvasResizeMountOptions,
  ): CanvasResizeMountResult {
    const doc = options.canvas.ownerDocument;
    ensureStyles(doc);

    const canvas = options.canvas;
    const layer = doc.createElement("div");
    layer.className = CANVAS_RESIZE_LAYER_CLASS;
    layer.hidden = true;
    canvas.appendChild(layer);

    const box = doc.createElement("div");
    box.className = CANVAS_RESIZE_BOX_CLASS;
    layer.appendChild(box);

    const handles = new Map<ResizeHandle, HTMLButtonElement>();
    for (const handleId of HANDLES) {
      const handle = doc.createElement("button");
      handle.type = "button";
      handle.className = CANVAS_RESIZE_HANDLE_CLASS;
      handle.dataset.handle = handleId;
      handle.setAttribute("aria-label", HANDLE_LABEL[handleId]);
      handle.style.cursor = CURSOR_BY_HANDLE[handleId];
      box.appendChild(handle);
      handles.set(handleId, handle);
    }

    let targetElement: HTMLElement | null = null;
    let targetElementId: string | null = null;
    let activeSession: ResizeSession | null = null;
    let resizing = false;
    let resizeModeActive = false;

    const syncResizeModeClass = () => {
      if (targetElement) {
        targetElement.classList.toggle(
          CANVAS_RESIZE_MODE_CLASS,
          resizeModeActive,
        );
      }
    };

    const hide = () => {
      targetElement?.classList.remove(CANVAS_RESIZE_MODE_CLASS);
      layer.hidden = true;
      targetElement = null;
      targetElementId = null;
    };

    const exitResizeMode = () => {
      resizeModeActive = false;
      hide();
    };

    const enterResizeMode = () => {
      resizeModeActive = true;
      refresh();
    };

    const positionUi = () => {
      if (!targetElement) return;

      const rect = relativeRect(canvas, targetElement);
      box.style.left = `${rect.left}px`;
      box.style.top = `${rect.top}px`;
      box.style.width = `${rect.width}px`;
      box.style.height = `${rect.height}px`;

      for (const [handleId, handle] of handles) {
        const pos = handlePosition(handleId);
        handle.style.left = pos.left;
        handle.style.top = pos.top;
      }
    };

    const refresh = () => {
      if (!resizeModeActive || options.isBlocked?.() || resizing) {
        if (!resizing) hide();
        return;
      }

      const selectedId = options.editor.getState().selectedElement;
      if (!selectedId) {
        exitResizeMode();
        return;
      }

      const el = canvas.querySelector(
        `[${BLOCK_ELEMENT_ATTR}="${selectedId}"]`,
      );
      if (!(el instanceof HTMLElement) || !canvas.contains(el)) {
        exitResizeMode();
        return;
      }

      if (targetElement && targetElement !== el) {
        targetElement.classList.remove(CANVAS_RESIZE_MODE_CLASS);
      }

      targetElement = el;
      targetElementId = selectedId;
      layer.hidden = false;
      syncResizeModeClass();
      positionUi();
    };

    const commitResize = () => {
      if (!targetElement || !targetElementId) return;

      const model = options.editor.getSelectedElement();
      if (!model) return;

      const boxState = readElementBox(targetElement);
      const patch = buildSizeStylePatch(model, boxState);
      options.editor.updateElement(targetElementId, patch);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!activeSession || !targetElement) return;

      const nextBox = computeResizedBox(
        activeSession,
        event.clientX,
        event.clientY,
      );
      applyElementBox(targetElement, nextBox);
      positionUi();
    };

    const endResize = (event: PointerEvent) => {
      if (!activeSession) return;

      activeSession = null;
      resizing = false;
      commitResize();

      doc.removeEventListener("pointermove", onPointerMove);
      doc.removeEventListener("pointerup", endResize);
      doc.removeEventListener("pointercancel", endResize);

      if (event.target instanceof HTMLElement) {
        try {
          event.target.releasePointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
      }

      refresh();
    };

    const onHandlePointerDown = (event: PointerEvent) => {
      if (!(event.currentTarget instanceof HTMLElement)) return;
      if (!targetElement || !targetElementId) return;

      event.preventDefault();
      event.stopPropagation();

      const handleId = event.currentTarget.dataset.handle as ResizeHandle | undefined;
      if (!handleId) return;

      resizing = true;
      const startClientRect = targetElement.getBoundingClientRect();
      activeSession = {
        handle: handleId,
        elementId: targetElementId,
        startClientRect,
        startBox: readElementBox(targetElement),
        aspectRatio: resolveStartAspectRatio(startClientRect),
      };

      event.currentTarget.setPointerCapture(event.pointerId);
      doc.addEventListener("pointermove", onPointerMove);
      doc.addEventListener("pointerup", endResize);
      doc.addEventListener("pointercancel", endResize);
    };

    for (const handle of handles.values()) {
      handle.addEventListener("pointerdown", onHandlePointerDown);
    }

    const onDoubleClick = (event: MouseEvent) => {
      if (!(event.target instanceof HTMLElement)) return;

      const elementNode = event.target.closest(`[${BLOCK_ELEMENT_ATTR}]`);
      if (!(elementNode instanceof HTMLElement) || !canvas.contains(elementNode)) {
        return;
      }

      const elementId = elementNode.getAttribute(BLOCK_ELEMENT_ATTR);
      if (!elementId || /^lyt-.+-root$/.test(elementId)) return;

      event.preventDefault();
      event.stopPropagation();

      options.editor.selectElement(elementId);
      enterResizeMode();
    };

    const onElementSelected = (event: { data?: { elementId?: string | null } }) => {
      const nextId = event.data?.elementId ?? null;
      const prevId = targetElementId;

      if (!resizeModeActive) return;
      if (nextId !== prevId) {
        exitResizeMode();
      }
    };

    const onViewportChanged = () => refresh();
    const onElementUpdated = () => {
      if (!resizing) refresh();
    };

    canvas.addEventListener("dblclick", onDoubleClick);
    options.editor.on("viewport:changed", onViewportChanged);
    options.editor.on("element:selected", onElementSelected);
    options.editor.on("element:updated", onElementUpdated);

    const resizeObserver = new ResizeObserver(() => {
      if (resizeModeActive && !resizing) positionUi();
    });
    resizeObserver.observe(canvas);

    return {
      cleanup: () => {
        exitResizeMode();
        layer.remove();
        resizeObserver.disconnect();
        canvas.removeEventListener("dblclick", onDoubleClick);
        options.editor.off("viewport:changed", onViewportChanged);
        options.editor.off("element:selected", onElementSelected);
        options.editor.off("element:updated", onElementUpdated);
        doc.removeEventListener("pointermove", onPointerMove);
        doc.removeEventListener("pointerup", endResize);
        doc.removeEventListener("pointercancel", endResize);
      },
      refresh,
      isResizing: () => resizing,
      isResizeModeActive: () => resizeModeActive,
      enterResizeMode,
      exitResizeMode,
    };
  }
}
