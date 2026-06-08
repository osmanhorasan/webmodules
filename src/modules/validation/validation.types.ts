/**
 * @fileoverview Validation type definitions
 * @module validation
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

