/**
 * @fileoverview Layout type definitions
 * @module layout
 */

import type { ID, Timestamp } from "../common/index";
import type { HTMLElementTypes } from "../html/index";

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
  readonly structure: HTMLElementTypes;
  readonly slots: Readonly<Record<string, LayoutSlot>>;
  readonly styles?: string;
  readonly scripts?: string;
  readonly responsive?: boolean;
  readonly breakpoints?: Breakpoints;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

