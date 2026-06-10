/**
 * @fileoverview Eski şema formatı tip tanımları (deprecated)
 * @module legacy
 *
 * Ne iş yapar?
 * Geriye dönük uyumluluk için eski `schema` formatını tanımlar. Yeni kod `ProjectSchema` kullanmalıdır.
 *
 * Nerede kullanılır?
 * - controllers/legacy/legacy.controllers.ts
 */
import type { HTMLElementTypes } from "../html/index";
import type { DropZone } from "../dragdrop/index";
import type { ProjectSchema } from "../project/index";

export type { ProjectSchema };

export type HTMLElementAttributes = Partial<
  HTMLElementTagNameMap[keyof HTMLElementTagNameMap] & Record<string, unknown>
>;

/**
 * @deprecated Use ProjectSchema instead
 */
export interface schema {
  readonly dataWrapper: {
    readonly elements: readonly HTMLElementTypes[];
    readonly metadata?: {
      readonly version?: string;
      readonly created?: string;
      readonly modified?: string;
      readonly author?: string;
    };
    readonly config?: {
      readonly dropZones?: readonly DropZone[];
      readonly allowedTags?: readonly string[];
      readonly defaultAttributes?: HTMLElementAttributes;
    };
  };
  readonly project?: ProjectSchema;
}
