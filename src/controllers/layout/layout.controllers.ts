/**
 * @fileoverview Layout oluşturma ve doğrulama
 * @module layout/utils
 *
 * Ne iş yapar?
 * `LayoutControllers.create` ve `validate` ile sayfa düzeni şablonları yönetilir.
 *
 * Nerede kullanılır?
 * - controllers/project
 * - controllers/builder
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Layout, LayoutSlot } from "../../modules/layout/index";
import { HTMLElementControllers } from "../html/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace LayoutControllers {
  export function create(
    id: ID,
    name: string,
    structure: HTMLElementTypes,
    slots: Record<string, LayoutSlot>,
    options?: Partial<Layout>,
  ): Layout {
    return {
      id,
      name,
      structure,
      slots,
      ...options,
    };
  }

  export function validate(layout: Layout): ValidationResult {
    const errors: ValidationError[] = [];

    if (!layout.id)
      errors.push({
        field: "id",
        message: "Layout ID is required",
        code: "REQUIRED",
      });
    if (!layout.name)
      errors.push({
        field: "name",
        message: "Layout name is required",
        code: "REQUIRED",
      });
    if (!layout.structure)
      errors.push({
        field: "structure",
        message: "Layout structure is required",
        code: "REQUIRED",
      });
    else if (!HTMLElementControllers.validate(layout.structure)) {
      errors.push({
        field: "structure",
        message: "Layout structure is invalid",
        code: "INVALID",
      });
    }
    if (!layout.slots || Object.keys(layout.slots).length === 0)
      errors.push({
        field: "slots",
        message: "Layout must define at least one slot",
        code: "REQUIRED",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createLayout(
  id: ID,
  name: string,
  structure: HTMLElementTypes,
  slots: Record<string, LayoutSlot>,
  options?: Partial<Layout>,
): Layout {
  return LayoutControllers.create(id, name, structure, slots, options);
}
