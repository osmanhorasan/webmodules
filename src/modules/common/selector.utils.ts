/**
 * @fileoverview Selector utility functions
 * @module types/selector
 */

import type { Selector } from "./core.types";

export function asSelector(selector: string): Selector {
  return selector as Selector;
}
