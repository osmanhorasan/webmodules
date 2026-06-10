/**
 * @fileoverview Sürükle-bırak yardımcıları
 * @module dragdrop/utils
 *
 * Ne iş yapar?
 * `DragDropControllers` ile drop zone, drag state ve drag event verisi oluşturulur ve doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/dragdrop/index.ts
 * - src/index.ts
 */
import type { ID, Selector } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type {
  DragEventData,
  DragDropState,
  DropZone,
} from "../../modules/dragdrop/index";
import { HTMLElementControllers } from "../html/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace DragDropControllers {
  export function createDropZone(
    id: ID,
    selector: Selector,
    options?: Partial<DropZone>,
  ): DropZone {
    return {
      id,
      selector,
      ...options,
    };
  }

  export function createState(options?: Partial<DragDropState>): DragDropState {
    return {
      isDragging: false,
      draggedElement: null,
      draggedElementId: null,
      dropTarget: null,
      dropZoneId: null,
      ...options,
    };
  }

  export function createDragEvent(
    element: HTMLElementTypes,
    options?: Partial<DragEventData>,
  ): DragEventData {
    return {
      element,
      ...options,
    };
  }

  export function validateDropZone(zone: DropZone): ValidationResult {
    const errors: ValidationError[] = [];

    if (!zone.id)
      errors.push({
        field: "id",
        message: "Drop zone ID is required",
        code: "REQUIRED",
      });
    if (!zone.selector)
      errors.push({
        field: "selector",
        message: "Drop zone selector is required",
        code: "REQUIRED",
      });
    if (zone.maxItems !== undefined && zone.maxItems < 1)
      errors.push({
        field: "maxItems",
        message: "Drop zone maxItems must be at least 1",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validateDragEvent(event: DragEventData): ValidationResult {
    const errors: ValidationError[] = [];

    if (!event.element)
      errors.push({
        field: "element",
        message: "Drag event element is required",
        code: "REQUIRED",
      });
    else if (!HTMLElementControllers.validate(event.element))
      errors.push({
        field: "element",
        message: "Drag event element is invalid",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validateState(state: DragDropState): ValidationResult {
    const errors: ValidationError[] = [];

    if (state.isDragging && !state.draggedElement && !state.draggedElementId)
      errors.push({
        field: "draggedElement",
        message: "A dragging state must include a dragged element or element ID",
        code: "REQUIRED",
      });

    if (
      state.isDragging &&
      state.draggedElement &&
      !HTMLElementControllers.validate(state.draggedElement)
    )
      errors.push({
        field: "draggedElement",
        message: "Dragged element is invalid",
        code: "INVALID",
      });

    if (
      state.dropTarget &&
      !HTMLElementControllers.validate(state.dropTarget)
    )
      errors.push({
        field: "dropTarget",
        message: "Drop target element is invalid",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createDropZone(
  id: ID,
  selector: Selector,
  options?: Partial<DropZone>,
): DropZone {
  return DragDropControllers.createDropZone(id, selector, options);
}

export function createDragDropState(
  options?: Partial<DragDropState>,
): DragDropState {
  return DragDropControllers.createState(options);
}

export function createDragEventData(
  element: HTMLElementTypes,
  options?: Partial<DragEventData>,
): DragEventData {
  return DragDropControllers.createDragEvent(element, options);
}
