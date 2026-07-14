/**
 * @fileoverview Block (palet + instance) tip tanımları.
 * @module block
 *
 * Ne iş yapar?
 * Component şablonlarından türetilen palet tanımlarını (`BlockDefinition`) ve
 * sayfadaki somut örnekleri (`BlockInstance`) modeller.
 *
 * Nerede kullanılır?
 * - controllers/block — oluşturma, instantiate, registry
 * - controllers/editor — insertBlock, getBlocks API
 */
import type { ID } from "../common/index";
import type { ElementCategory } from "../element/index";
import type { HTMLElementTypes } from "../html/index";

export const BLOCK_INSTANCE_ATTR = "data-wm-block-instance" as const;
export const BLOCK_COMPONENT_ATTR = "data-wm-component-id" as const;
export const BLOCK_ELEMENT_ATTR = "data-wm-element-id" as const;
export const BLOCK_DROPPABLE_ATTR = "data-wm-droppable" as const;
export const BLOCK_EDITOR_CLASS = "wm-editor-block" as const;
export const BLOCK_PLACEHOLDER_CLASS = "wm-block-placeholder-label" as const;

export type BlockSourceType = "component" | "html";

export interface BlockPaletteMeta {
  readonly paletteOrder?: number;
  readonly enabled?: boolean;
  readonly icon?: string;
  readonly description?: string;
}

export interface BlockDefinition {
  readonly id: ID;
  readonly sourceType: BlockSourceType;
  readonly label: string;
  readonly category: ElementCategory;
  /** Component kaynaklı bloklar için */
  readonly componentId?: ID;
  /** HTML primitive kaynaklı bloklar için */
  readonly htmlTemplate?: HTMLElementTypes;
  readonly icon?: string;
  readonly paletteOrder?: number;
  readonly enabled?: boolean;
  readonly description?: string;
  /** Palet önizlemesi için sütun oranları */
  readonly palettePreview?: readonly number[];
  /** Kurulu eklenti / UI kit provenance (yoksa varsayılan veya proje) */
  readonly extensionId?: string;
}

export interface BlockInstance {
  readonly instanceId: ID;
  readonly componentId: ID;
  readonly blockId: ID;
  readonly element: HTMLElementTypes;
  readonly props?: Readonly<Record<string, unknown>>;
}

export interface BlockInsertOptions {
  readonly pageId?: ID;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly instanceId?: ID;
  /** Nested drop hedefi */
  readonly targetElementId?: ID;
}

export type BlockLibrary = Readonly<
  Partial<Record<ElementCategory, readonly BlockDefinition[]>>
>;
