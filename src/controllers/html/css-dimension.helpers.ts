/**
 * @fileoverview CSS boyut değerlerini parse/format
 * @module html/css-dimension
 */
import { TOKEN_UNIT_VALUE } from "../ui/unit-picker/unit-picker.controllers";

export { TOKEN_UNIT_VALUE };

export interface ParsedCssDimension {
  readonly value: string;
  readonly unit: string;
  readonly keyword: boolean;
  readonly isToken: boolean;
}

export const DEFAULT_LENGTH_UNITS = ["px", "%", "rem", "em", "vh", "vw"] as const;
export const DEFAULT_SIZE_KEYWORDS = ["auto", "none", "fit-content"] as const;

const CSS_VAR_PATTERN = /^var\(--[\w-]+(?:,\s*.+)?\)$/i;
const DIMENSION_PATTERN =
  /^(-?(?:\d+\.?\d*|\.\d+))([a-z%]+)?$/i;

export function isCssTokenValue(raw: string): boolean {
  return CSS_VAR_PATTERN.test(raw.trim());
}

export function parseCssDimension(
  raw: string,
  options?: {
    readonly keywords?: readonly string[];
    readonly allowUnitless?: boolean;
  },
): ParsedCssDimension {
  const trimmed = raw.trim();
  const keywords = options?.keywords ?? [];

  if (!trimmed) {
    return { value: "", unit: "px", keyword: false, isToken: false };
  }

  if (isCssTokenValue(trimmed)) {
    return { value: trimmed, unit: "token", keyword: false, isToken: true };
  }

  const lower = trimmed.toLowerCase();
  if (keywords.some((keyword) => keyword.toLowerCase() === lower)) {
    return { value: "", unit: lower, keyword: true, isToken: false };
  }

  const match = trimmed.match(DIMENSION_PATTERN);
  if (match) {
    const value = match[1] ?? "";
    const unit = match[2] ?? (options?.allowUnitless ? "" : "px");
    return { value, unit, keyword: false, isToken: false };
  }

  return { value: trimmed, unit: "", keyword: false, isToken: false };
}

export function formatCssDimension(value: string, unit: string): string {
  const trimmedValue = value.trim();
  const trimmedUnit = unit.trim().toLowerCase();

  if (trimmedUnit === "token") {
    return trimmedValue;
  }

  if (!trimmedValue) {
    if (
      trimmedUnit === "auto" ||
      trimmedUnit === "none" ||
      trimmedUnit === "fit-content" ||
      trimmedUnit === "inherit" ||
      trimmedUnit === "initial"
    ) {
      return trimmedUnit;
    }
    return "";
  }

  if (!trimmedUnit) {
    return trimmedValue;
  }

  return `${trimmedValue}${trimmedUnit}`;
}

export function readDimensionControlValue(
  valueInput: HTMLInputElement,
  unitSelect: HTMLSelectElement,
  options?: { readonly tokenUnitValue?: string },
): string {
  const unit = unitSelect.value;
  const tokenUnit = options?.tokenUnitValue ?? "token";
  if (unit === tokenUnit) {
    return valueInput.value.trim();
  }
  if (unit === "auto" || unit === "none" || unit === "fit-content") {
    return unit;
  }
  return formatCssDimension(valueInput.value, unit);
}
