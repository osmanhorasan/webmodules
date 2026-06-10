/**
 * @fileoverview Eski şema dönüşüm yardımcıları
 * @module legacy/utils
 *
 * Ne iş yapar?
 * `LegacyControllers` ile deprecated `schema` formatı oluşturulur ve doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/legacy/index.ts
 * - src/index.ts
 */
import type { HTMLElementTypes } from "../../modules/html/index";
import type { schema, ProjectSchema } from "../../modules/legacy/index";
import { HTMLElementControllers } from "../html/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace LegacyControllers {
  export function create(
    elements: readonly HTMLElementTypes[],
    options?: {
      metadata?: NonNullable<schema["dataWrapper"]["metadata"]>;
      config?: NonNullable<schema["dataWrapper"]["config"]>;
      project?: ProjectSchema;
    },
  ): schema {
    return {
      dataWrapper: {
        elements,
        metadata: options?.metadata,
        config: options?.config,
      },
      project: options?.project,
    };
  }

  export function validate(legacy: schema): ValidationResult {
    const errors: ValidationError[] = [];

    if (!legacy.dataWrapper)
      errors.push({
        field: "dataWrapper",
        message: "Legacy dataWrapper is required",
        code: "REQUIRED",
      });
    else {
      if (
        !legacy.dataWrapper.elements ||
        legacy.dataWrapper.elements.length === 0
      )
        errors.push({
          field: "dataWrapper.elements",
          message: "Legacy schema must have at least one element",
          code: "REQUIRED",
        });
      else {
        const invalidIndex = legacy.dataWrapper.elements.findIndex(
          (el) => !HTMLElementControllers.validate(el),
        );
        if (invalidIndex !== -1)
          errors.push({
            field: `dataWrapper.elements[${invalidIndex}]`,
            message: "Legacy schema element is invalid",
            code: "INVALID",
          });
      }
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createLegacySchema(
  elements: readonly HTMLElementTypes[],
  options?: {
    metadata?: NonNullable<schema["dataWrapper"]["metadata"]>;
    config?: NonNullable<schema["dataWrapper"]["config"]>;
    project?: ProjectSchema;
  },
): schema {
  return LegacyControllers.create(elements, options);
}
