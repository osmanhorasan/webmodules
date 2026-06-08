/**
 * @fileoverview Legacy type definitions for backward compatibility
 * @module legacy
 * @deprecated Use ProjectSchema instead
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
