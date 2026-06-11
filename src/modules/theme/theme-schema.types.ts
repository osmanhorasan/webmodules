/**
 * @fileoverview Tema özellik şeması tip tanımları
 * @module theme/schema
 */
export type ThemePropertyFieldType =
  | "string"
  | "number"
  | "boolean"
  | "textarea"
  | "select"
  | "path"
  | "color";

export interface ThemePropertyField {
  readonly path: string;
  readonly label: string;
  readonly type: ThemePropertyFieldType;
  readonly section: string;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly options?: readonly { readonly label: string; readonly value: string }[];
}
