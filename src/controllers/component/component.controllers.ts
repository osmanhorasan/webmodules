/**
 * @fileoverview Component utility functions
 * @module component/utils
 */

import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Component } from "../../modules/component/index";
import { HTMLElementControllers } from "../html/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace ComponentControllers {
  export function create(
    id: ID,
    name: string,
    element: HTMLElementTypes,
    options?: Partial<Component>,
  ): Component {
    return {
      id,
      name,
      category: options?.category || "ui",
      element,
      metadata: {
        id,
        type: "component",
        category: options?.category || "ui",
        label: name,
        ...options?.metadata,
      },
      ...options,
    };
  }

  export function validate(component: Component): ValidationResult {
    const errors: ValidationError[] = [];

    if (!component.id)
      errors.push({
        field: "id",
        message: "Component ID is required",
        code: "REQUIRED",
      });
    if (!component.name)
      errors.push({
        field: "name",
        message: "Component name is required",
        code: "REQUIRED",
      });
    if (!HTMLElementControllers.validate(component.element)) {
      errors.push({
        field: "element",
        message: "Component element is invalid",
        code: "INVALID",
      });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createComponent(
  id: ID,
  name: string,
  element: HTMLElementTypes,
  options?: Partial<Component>,
): Component {
  return ComponentControllers.create(id, name, element, options);
}
