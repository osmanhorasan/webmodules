/**
 * @fileoverview HTML element özellik şeması tip tanımları
 * @module html/element-schema
 */
import type { ModalFieldType } from "../ui/modal/modal.types";

export type ElementPropertyFieldType = ModalFieldType;

export interface ElementPropertyFieldOption {
  readonly label: string;
  readonly value: string;
}

export interface ElementPropertyField {
  readonly path: string;
  readonly label: string;
  readonly type: ElementPropertyFieldType;
  readonly section: string;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly options?: readonly ElementPropertyFieldOption[];
}

export interface ElementTagSchema {
  readonly tag: string;
  readonly fields: readonly ElementPropertyField[];
}
