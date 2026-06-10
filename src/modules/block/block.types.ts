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

export interface BlockPaletteMeta {
  readonly paletteOrder?: number;
  readonly enabled?: boolean;
  readonly icon?: string;
  readonly description?: string;
}

export interface BlockDefinition {
  readonly id: ID;
  readonly componentId: ID;
  readonly label: string;
  readonly category: ElementCategory;
  readonly icon?: string;
  readonly paletteOrder?: number;
  readonly enabled?: boolean;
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
}

export type BlockLibrary = Readonly<
  Partial<Record<ElementCategory, readonly BlockDefinition[]>>
>;
