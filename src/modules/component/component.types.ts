/**
 * @fileoverview Yeniden kullanılabilir UI bileşen tip tanımları
 * @module component
 *
 * Ne iş yapar?
 * `Component`, `ComponentProp`, `ComponentSlot` ve `ComponentLibrary` ile editör bileşen kütüphanesini modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - modules/builder
 * - controllers/component
 * - controllers/editor
 * - controllers/guards
 */
import type { ID, Timestamp } from "../common/index";
import type { HTMLElementTypes } from "../html/index";
import type { ElementCategory, ElementMetadata } from "../element/index";

export type PropType =
  | "string"
  | "number"
  | "boolean"
  | "object"
  | "array"
  | "function"
  | "any";

export interface ComponentProp {
  readonly type: PropType;
  readonly default?: any;
  readonly required?: boolean;
  readonly description?: string;
  readonly validator?: (value: any) => boolean;
  readonly options?: readonly any[];
}

export interface ComponentSlot {
  readonly description?: string;
  readonly default?: readonly HTMLElementTypes[];
  readonly required?: boolean;
  readonly multiple?: boolean;
}

export interface ComponentDataSource {
  readonly endpointId?: ID;
  /** Son şema yüklemeden gelen alan yolları */
  readonly fieldPaths?: readonly string[];
}

export interface Component {
  readonly id: ID;
  readonly name: string;
  readonly category: ElementCategory;
  /** Özel alt gruplama: Blog, Login, Kartlar vb. */
  readonly group?: string;
  readonly element: HTMLElementTypes;
  readonly metadata: ElementMetadata;
  readonly dataSource?: ComponentDataSource;
  readonly props?: Readonly<Record<string, ComponentProp>>;
  readonly slots?: Readonly<Record<string, ComponentSlot>>;
  readonly styles?: string;
  readonly scripts?: string;
  readonly dependencies?: readonly ID[];
  readonly version?: string;
  /** Kurulu eklenti / UI kit kaynağı */
  readonly extensionId?: string;
  readonly extensionVersion?: string;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

export type ComponentLibrary = Readonly<
  Record<ElementCategory, readonly Component[]>
>;
