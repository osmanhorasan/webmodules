/**
 * @fileoverview Editor validation kararları — proje / sayfa / bileşen / element
 * @module editor/validation
 */
import type { ID } from "../../modules/common/index";
import type { Page } from "../../modules/page/index";
import type { Component } from "../../modules/component/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ValidationError, ValidationResult, ValidationRule } from "../../modules/validation/index";
import { ComponentControllers } from "../component/component.controllers";
import { ProjectControllers } from "../project/project.controllers";
import type { ProjectSchema } from "../../modules/project/index";

export const DISABLED_VALIDATION_OK: ValidationResult = {
  valid: true,
  errors: [],
  warnings: [],
};

export function validateEditorProject(
  enabled: boolean,
  project: ProjectSchema,
): ValidationResult {
  if (!enabled) return DISABLED_VALIDATION_OK;
  return ProjectControllers.validate(project);
}

export function validateEditorPage(
  enabled: boolean,
  page: Page | undefined,
  pageId: ID,
): ValidationResult {
  if (!enabled) return DISABLED_VALIDATION_OK;
  if (!page) {
    return {
      valid: false,
      errors: [
        {
          field: "page",
          message: `Sayfa bulunamadı: ${pageId}`,
          code: "NOT_FOUND",
        },
      ],
      warnings: [],
    };
  }

  const errors: ValidationError[] = [];
  if (!page.title) {
    errors.push({
      field: "title",
      message: "Sayfa başlığı gerekli",
      code: "REQUIRED",
    });
  }
  if (!page.route) {
    errors.push({
      field: "route",
      message: "Sayfa route gerekli",
      code: "REQUIRED",
    });
  }
  return { valid: errors.length === 0, errors, warnings: [] };
}

export function validateEditorComponent(
  enabled: boolean,
  component: Component | undefined,
  componentId: ID,
): ValidationResult {
  if (!enabled) return DISABLED_VALIDATION_OK;
  if (!component) {
    return {
      valid: false,
      errors: [
        {
          field: "component",
          message: `Component bulunamadı: ${componentId}`,
          code: "NOT_FOUND",
        },
      ],
      warnings: [],
    };
  }
  return ComponentControllers.validate(component);
}

export function validateEditorElement(
  enabled: boolean,
  element: HTMLElementTypes,
  rules?: ValidationRule[],
): ValidationResult {
  if (!enabled) return DISABLED_VALIDATION_OK;

  const errors: ValidationError[] = [];
  if (!element.tag) {
    errors.push({
      field: "tag",
      message: "Element tag gerekli",
      code: "REQUIRED",
    });
  }

  if (rules) {
    for (const rule of rules) {
      if (
        rule.type === "required" &&
        !element.content &&
        (!element.children || element.children.length === 0)
      ) {
        errors.push({
          field: "content",
          message: rule.message || "İçerik gerekli",
          code: "REQUIRED",
          rule,
        });
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings: [] };
}
