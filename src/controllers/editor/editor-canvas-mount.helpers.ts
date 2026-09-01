/**
 * @fileoverview Canvas selection / reorder / resize / empty / drag-drop mount
 * @module editor/canvas-mount
 */
import type { DropZone } from "../../modules/dragdrop/index";
import type { Selector } from "../../modules/common/index";
import type Editor from "./editor.controllers";
import {
  CanvasSelectionController,
  type CanvasSelectionMountResult,
} from "../canvas/canvas-selection.controllers";
import {
  CanvasReorderController,
  type CanvasReorderMountResult,
} from "../canvas/canvas-reorder.controllers";
import {
  CanvasResizeController,
  type CanvasResizeMountResult,
} from "../canvas/canvas-resize.controllers";
import {
  CanvasEmptyStateController,
  type CanvasEmptyStateMountResult,
} from "../canvas/canvas-empty-state.controllers";
import {
  CanvasApiBindBadgesController,
  type CanvasApiBindBadgesMountResult,
} from "../canvas/canvas-api-bind-badges.controllers";
import {
  CANVAS_DROP_ZONE_ID,
  DragDropDomBridge,
  type DragDropDomHandlers,
} from "../dragdrop/dragdrop.dom";
import {
  EditorKeyboardController,
  type EditorKeyboardMountResult,
} from "./editor-keyboard.controllers";

export function createCanvasDropZone(): DropZone {
  return {
    id: CANVAS_DROP_ZONE_ID,
    selector: '[data-wm-panel="canvas"]' as Selector,
    allowMultiple: true,
    allowNested: true,
  };
}

export function remountCanvasSelection(params: {
  previous?: CanvasSelectionMountResult | null;
  canvas: HTMLElement;
  editor: Editor;
  isInteractionBlocked: () => boolean;
  onEscape: () => boolean;
}): CanvasSelectionMountResult {
  params.previous?.cleanup();
  return CanvasSelectionController.mount({
    canvas: params.canvas,
    editor: params.editor,
    isInteractionBlocked: params.isInteractionBlocked,
    onEscape: params.onEscape,
  });
}

export function remountCanvasReorder(params: {
  enabled: boolean;
  previous?: CanvasReorderMountResult | null;
  canvas: HTMLElement;
  editor: Editor;
  isBlocked: () => boolean;
}): CanvasReorderMountResult | undefined {
  if (!params.enabled) return undefined;
  params.previous?.cleanup();
  return CanvasReorderController.mount({
    canvas: params.canvas,
    editor: params.editor,
    isBlocked: params.isBlocked,
  });
}

export function remountCanvasResize(params: {
  previous?: CanvasResizeMountResult | null;
  canvas?: HTMLElement;
  editor: Editor;
  isBlocked: () => boolean;
}): CanvasResizeMountResult | undefined {
  if (!params.canvas) return undefined;
  params.previous?.cleanup();
  return CanvasResizeController.mount({
    canvas: params.canvas,
    editor: params.editor,
    isBlocked: params.isBlocked,
  });
}

export function mountCanvasEmptyAndBadges(params: {
  canvas?: HTMLElement;
  canvasHost: HTMLElement;
  editor: Editor;
}):
  | {
      empty: CanvasEmptyStateMountResult;
      badges: CanvasApiBindBadgesMountResult;
    }
  | undefined {
  if (!params.canvas) return undefined;
  return {
    empty: CanvasEmptyStateController.mount(params.canvas, params.editor),
    badges: CanvasApiBindBadgesController.mount(
      params.canvasHost,
      params.editor,
    ),
  };
}

export function mountCanvasDragDropBridge(params: {
  enabled: boolean;
  previousCleanup?: () => void;
  registerDropZone: (zone: DropZone) => void;
  canvas: HTMLElement;
  onDrop: DragDropDomHandlers["onDrop"];
}): (() => void) | undefined {
  if (!params.enabled) return undefined;
  params.registerDropZone(createCanvasDropZone());
  params.previousCleanup?.();
  return DragDropDomBridge.mount({
    canvas: params.canvas,
    dropZoneId: CANVAS_DROP_ZONE_ID,
    allowNested: true,
    handlers: { onDrop: params.onDrop },
  }).cleanup;
}

export function remountEditorKeyboard(params: {
  previous?: EditorKeyboardMountResult | null;
  root: HTMLElement;
  editor: Editor;
}): EditorKeyboardMountResult {
  params.previous?.destroy();
  return EditorKeyboardController.mount(params.root, params.editor);
}
