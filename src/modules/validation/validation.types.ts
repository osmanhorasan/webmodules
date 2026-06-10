/**
 * @fileoverview Doğrulama kural ve sonuç tip tanımları
 * @module validation
 *
 * Ne iş yapar?
 * `ValidationRule`, `ValidationError` ve `ValidationResult` ile tüm domain doğrulama sözleşmesini tanımlar.
 *
 * Nerede kullanılır?
 * - Tüm domain controller'ları
 * - controllers/editor
 * - modules/builder
 * - modules/dragdrop
 */
export type ValidationRuleType = "required" | "minLength" | "maxLength" | "pattern" | "custom" | "unique" | "allowedTags" | "maxChildren";

export interface ValidationRule {
  readonly type: ValidationRuleType;
  readonly value?: any;
  readonly message?: string;
  readonly validator?: (value: any) => boolean;
}

export interface ValidationError {
  readonly field: string;
  readonly message: string;
  readonly code: string;
  readonly rule?: ValidationRule;
}

export interface ValidationWarning {
  readonly field: string;
  readonly message: string;
  readonly code: string;
  readonly suggestion?: string;
}

export interface ValidationResult {
  readonly valid: boolean;
  readonly errors: readonly ValidationError[];
  readonly warnings: readonly ValidationWarning[];
}

