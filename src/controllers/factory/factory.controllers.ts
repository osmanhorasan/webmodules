/**
 * @fileoverview Factory utility functions
 * @module factory/utils
 */

import {
  FactoryRegistry,
  type Factory,
} from "../../modules/factory/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace FactoryControllers {
  export function createRegistry<T = unknown>(): FactoryRegistry<T> {
    return new FactoryRegistry<T>();
  }

  export function register<T = unknown, P extends unknown[] = unknown[]>(
    registry: FactoryRegistry<T>,
    name: string,
    factory: Factory<T, P>,
  ): void {
    registry.register(name, factory);
  }

  export function validateName(name: string): ValidationResult {
    const errors: ValidationError[] = [];

    if (!name || name.trim().length === 0)
      errors.push({
        field: "name",
        message: "Factory name is required",
        code: "REQUIRED",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validateRegistration(
    registry: FactoryRegistry,
    name: string,
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const nameResult = validateName(name);
    errors.push(...nameResult.errors);

    if (nameResult.valid && !registry.has(name))
      errors.push({
        field: "name",
        message: `Factory "${name}" is not registered`,
        code: "NOT_FOUND",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createFactoryRegistry<T = unknown>(): FactoryRegistry<T> {
  return FactoryControllers.createRegistry<T>();
}
