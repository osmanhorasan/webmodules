/**
 * @fileoverview Doğrulama sonuç ve kural yardımcıları
 * @module validation/utils
 *
 * Ne iş yapar?
 * `ValidationControllers` ile validation result/error/warning oluşturma, birleştirme ve kural doğrulama yapılır.
 *
 * Nerede kullanılır?
 * - controllers/validation/index.ts
 * - src/index.ts
 */
import type {
  ValidationRule,
  ValidationRuleType,
  ValidationError,
  ValidationWarning,
  ValidationResult,
} from "../../modules/validation/index";

const VALIDATION_RULE_TYPES: readonly ValidationRuleType[] = [
  "required",
  "minLength",
  "maxLength",
  "pattern",
  "custom",
  "unique",
  "allowedTags",
  "maxChildren",
];

export namespace ValidationControllers {
  export function createResult(
    valid: boolean,
    errors: ValidationError[] = [],
    warnings: ValidationWarning[] = [],
  ): ValidationResult {
    return { valid, errors, warnings };
  }

  export function createError(
    field: string,
    message: string,
    code: string,
    rule?: ValidationRule,
  ): ValidationError {
    return { field, message, code, rule };
  }

  export function createWarning(
    field: string,
    message: string,
    code: string,
    suggestion?: string,
  ): ValidationWarning {
    return { field, message, code, suggestion };
  }

  export function createRule(
    type: ValidationRuleType,
    options?: Omit<ValidationRule, "type">,
  ): ValidationRule {
    return { type, ...options };
  }

  export function merge(...results: ValidationResult[]): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    for (const result of results) {
      errors.push(...result.errors);
      warnings.push(...result.warnings);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  export function validateRule(rule: ValidationRule): ValidationResult {
    const errors: ValidationError[] = [];

    if (!rule.type)
      errors.push({
        field: "type",
        message: "Validation rule type is required",
        code: "REQUIRED",
      });
    else if (!VALIDATION_RULE_TYPES.includes(rule.type))
      errors.push({
        field: "type",
        message: "Validation rule type is invalid",
        code: "INVALID",
      });

    if (
      (rule.type === "minLength" ||
        rule.type === "maxLength" ||
        rule.type === "maxChildren") &&
      typeof rule.value !== "number"
    )
      errors.push({
        field: "value",
        message: `Rule "${rule.type}" requires a numeric value`,
        code: "REQUIRED",
      });

    if (rule.type === "pattern" && !(rule.value instanceof RegExp))
      errors.push({
        field: "value",
        message: 'Rule "pattern" requires a RegExp value',
        code: "REQUIRED",
      });

    if (rule.type === "custom" && typeof rule.validator !== "function")
      errors.push({
        field: "validator",
        message: 'Rule "custom" requires a validator function',
        code: "REQUIRED",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function run(
    value: unknown,
    rules: readonly ValidationRule[],
    field = "value",
  ): ValidationResult {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      const ruleResult = validateRule(rule);
      if (!ruleResult.valid) {
        ruleResult.errors.forEach((error) => {
          errors.push({
            ...error,
            field: `${field}.rule.${error.field}`,
          });
        });
        continue;
      }

      const message =
        rule.message ?? `Validation failed for rule "${rule.type}"`;

      switch (rule.type) {
        case "required":
          if (
            value === undefined ||
            value === null ||
            value === "" ||
            (Array.isArray(value) && value.length === 0)
          )
            errors.push({ field, message, code: "REQUIRED", rule });
          break;

        case "minLength": {
          const length = getLength(value);
          if (length !== null && length < (rule.value as number))
            errors.push({ field, message, code: "MIN_LENGTH", rule });
          break;
        }

        case "maxLength": {
          const length = getLength(value);
          if (length !== null && length > (rule.value as number))
            errors.push({ field, message, code: "MAX_LENGTH", rule });
          break;
        }

        case "pattern":
          if (
            typeof value === "string" &&
            !(rule.value as RegExp).test(value)
          )
            errors.push({ field, message, code: "PATTERN", rule });
          break;

        case "custom":
          if (!rule.validator?.(value))
            errors.push({ field, message, code: "CUSTOM", rule });
          break;

        case "allowedTags":
          if (
            isObject(value) &&
            typeof value.tag === "string" &&
            Array.isArray(rule.value) &&
            !(rule.value as string[]).includes(value.tag)
          )
            errors.push({ field, message, code: "ALLOWED_TAGS", rule });
          break;

        case "maxChildren":
          if (
            isObject(value) &&
            Array.isArray(value.children) &&
            value.children.length > (rule.value as number)
          )
            errors.push({ field, message, code: "MAX_CHILDREN", rule });
          break;

        case "unique":
          if (Array.isArray(value) && hasDuplicates(value))
            errors.push({ field, message, code: "UNIQUE", rule });
          break;
      }
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getLength(value: unknown): number | null {
  if (typeof value === "string" || Array.isArray(value)) return value.length;
  return null;
}

function hasDuplicates(values: readonly unknown[]): boolean {
  return new Set(values).size !== values.length;
}

export function createValidationResult(
  valid: boolean,
  errors: ValidationError[] = [],
  warnings: ValidationWarning[] = [],
): ValidationResult {
  return ValidationControllers.createResult(valid, errors, warnings);
}
