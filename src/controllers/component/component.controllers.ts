/**
 * @fileoverview Bileşen oluşturma, doğrulama ve builder
 * @module component/utils
 *
 * Ne iş yapar?
 * `ComponentControllers`, `ComponentBuilder` ve `createComponent` ile UI bileşenleri oluşturulur ve doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/editor
 * - controllers/project
 * - controllers/builder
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

export class ComponentBuilder {
  private id = "";
  private name = "";
  private element: HTMLElementTypes | null = null;
  private options: Partial<Component> = {};

  setId(id: ID): this {
    this.id = id;
    return this;
  }

  setName(name: string): this {
    this.name = name;
    return this;
  }

  setElement(element: HTMLElementTypes): this {
    this.element = element;
    return this;
  }

  setOptions(options: Partial<Component>): this {
    this.options = options;
    return this;
  }

  build(): Component {
    if (!this.id || !this.name || !this.element) {
      throw new Error("Component id, name and element are required");
    }
    return ComponentControllers.create(this.id, this.name, this.element, this.options);
  }
}
