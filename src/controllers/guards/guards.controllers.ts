/**
 * @fileoverview Type guard doğrulama wrapper'ları
 * @module guards/utils
 *
 * Ne iş yapar?
 * `GuardControllers` ile type guard fonksiyonları `ValidationResult` döndüren wrapper'lara sarılır.
 *
 * Nerede kullanılır?
 * - controllers/guards/index.ts
 * - src/index.ts
 */
import {
  isHTMLElement as isHTMLElementGuard,
  isComponent as isComponentGuard,
  isPage as isPageGuard,
  isAsset as isAssetGuard,
} from "../../modules/guards/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Component } from "../../modules/component/index";
import type { Page } from "../../modules/page/index";
import type { Asset } from "../../modules/asset/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

function invalidResult(field: string, message: string): ValidationResult {
  const errors: ValidationError[] = [
    { field, message, code: "INVALID" },
  ];
  return { valid: false, errors, warnings: [] };
}

export namespace GuardControllers {
  export function isHTMLElement(value: unknown): value is HTMLElementTypes {
    return isHTMLElementGuard(value);
  }

  export function isComponent(value: unknown): value is Component {
    return isComponentGuard(value);
  }

  export function isPage(value: unknown): value is Page {
    return isPageGuard(value);
  }

  export function isAsset(value: unknown): value is Asset {
    return isAssetGuard(value);
  }

  export function validateHTMLElement(value: unknown): ValidationResult {
    return isHTMLElement(value)
      ? { valid: true, errors: [], warnings: [] }
      : invalidResult("value", "Value is not a valid HTMLElement");
  }

  export function validateComponent(value: unknown): ValidationResult {
    return isComponent(value)
      ? { valid: true, errors: [], warnings: [] }
      : invalidResult("value", "Value is not a valid Component");
  }

  export function validatePage(value: unknown): ValidationResult {
    return isPage(value)
      ? { valid: true, errors: [], warnings: [] }
      : invalidResult("value", "Value is not a valid Page");
  }

  export function validateAsset(value: unknown): ValidationResult {
    return isAsset(value)
      ? { valid: true, errors: [], warnings: [] }
      : invalidResult("value", "Value is not a valid Asset");
  }
}
