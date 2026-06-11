/**
 * @fileoverview Sürükle-bırak tip tanımları
 * @module dragdrop
 *
 * Ne iş yapar?
 * Drag-drop olay verisi, drop zone ve editör sürükleme durumu (`DragDropState`) tiplerini tanımlar.
 *
 * Nerede kullanılır?
 * - controllers/editor/editor.controllers.ts
 * - controllers/dragdrop/dragdrop.controllers.ts
 * - modules/legacy/legacy.types.ts
 */
import type { HTMLElementTypes } from "../html/index";
import type { ID, Timestamp, Selector } from "../common/index";
import type { ElementMetadata } from "../element/index";
import type { ValidationRule } from "../validation/index";

export interface DragEventData {
  readonly element: HTMLElementTypes;
  readonly elementId?: ID;
  readonly sourceIndex?: number;
  readonly sourceContainer?: string;
  readonly metadata?: ElementMetadata;
  readonly timestamp?: Timestamp;
}

export interface DropZone {
  readonly id: ID;
  readonly selector: Selector;
  readonly accepts?: readonly string[];
  readonly maxItems?: number;
  readonly allowNested?: boolean;
  readonly allowMultiple?: boolean;
  readonly validationRules?: ValidationRule[];
}

export const WM_ELEMENT_DRAG_TYPE = "application/x-wm-element-id" as const;

export interface DragDropState {
  readonly isDragging: boolean;
  readonly draggedElement: HTMLElementTypes | null;
  readonly draggedElementId: ID | null;
  readonly dropTarget: HTMLElementTypes | null;
  readonly dropZoneId: ID | null;
  readonly preview?: HTMLElementTypes;
  readonly isValidDrop?: boolean;
}

