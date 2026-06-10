/**
 * @fileoverview CSS seçici dönüştürme yardımcıları.
 * @module types/selector
 *
 * Ne iş yapar?
 * Düz string değerleri branded `Selector` tipine dönüştürür (`asSelector`).
 *
 * Nerede kullanılır?
 * - `controllers/dragdrop` — drop zone hedef seçicileri
 * - `modules/common/index.ts` üzerinden paket dışına export
 */

import type { Selector } from "./core.types";

export function asSelector(selector: string): Selector {
  return selector as Selector;
}
