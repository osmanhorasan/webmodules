/**
 * @fileoverview Editör element meta veri tip tanımları
 * @module element
 *
 * Ne iş yapar?
 * Editör paletindeki öğelerin kategori, tip ve etiket bilgilerini `ElementMetadata` ile tanımlar.
 *
 * Nerede kullanılır?
 * - modules/component/component.types.ts
 * - modules/dragdrop/dragdrop.types.ts
 */
import type { ID, Timestamp } from "../common/index";

export type ElementType =
  | "component"
  | "element"
  | "container"
  | "layout"
  | "page";
export type ElementCategory =
  | "ui"
  | "form"
  | "navigation"
  | "content"
  | "media"
  | "layout"
  | "utility"
  | "custom";

export interface ElementMetadata {
  readonly id: ID;
  readonly type: ElementType;
  readonly category?: ElementCategory;
  readonly label?: string;
  readonly icon?: string;
  readonly description?: string;
  readonly draggable?: boolean;
  readonly droppable?: boolean;
  readonly editable?: boolean;
  readonly deletable?: boolean;
  readonly cloneable?: boolean;
  readonly tags?: readonly string[];
  readonly version?: string;
  readonly author?: string;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}
