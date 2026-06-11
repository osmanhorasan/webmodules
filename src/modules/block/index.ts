/**
 * @fileoverview Block modülü — barrel export.
 * @module block
 *
 * Ne iş yapar?
 * Block palet ve instance tip tanımlarını dışa aktarır.
 *
 * Nerede kullanılır?
 * - controllers/block
 * - controllers/editor
 * - modules/project
 */
export * from "./block.types";
export * from "./block.config.types";
export type {
  BlockManagerBlockInput,
  EditorBlockManagerConfig,
} from "./block.config.types";
