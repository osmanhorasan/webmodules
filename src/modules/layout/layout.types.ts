/**
 * @fileoverview Sayfa düzeni (layout) tip tanımları
 * @module layout
 *
 * Ne iş yapar?
 * `Layout`, `LayoutSlot` ve `Breakpoints` ile sayfa iskelet yapısını modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - controllers/layout
 * - controllers/editor
 * - controllers/builder
 */
import type { ID, Timestamp } from "../common/index";
import type { HTMLElementTypes } from "../html/index";
import type { ElementCategory } from "../element/index";

export interface LayoutSlot {
  readonly description?: string;
  readonly required?: boolean;
  readonly default?: readonly HTMLElementTypes[];
}

export interface Breakpoints {
  readonly mobile?: string;
  readonly tablet?: string;
  readonly desktop?: string;
  readonly wide?: string;
}

export interface Layout {
  readonly id: ID;
  readonly name: string;
  readonly description?: string;
  readonly category?: ElementCategory;
  /** Alt gruplama: Blog, Dashboard, Auth vb. */
  readonly group?: string;
  readonly structure: HTMLElementTypes;
  readonly slots: Readonly<Record<string, LayoutSlot>>;
  readonly styles?: string;
  readonly scripts?: string;
  readonly responsive?: boolean;
  readonly breakpoints?: Breakpoints;
  /** Kurulu eklenti / UI kit kaynağı */
  readonly extensionId?: string;
  readonly extensionVersion?: string;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

