/**
 * @fileoverview Path (yol) dönüştürme yardımcıları.
 * @module types/path
 *
 * Ne iş yapar?
 * Düz string değerleri branded `Path` tipine güvenli şekilde dönüştürür (`asPath`).
 *
 * Nerede kullanılır?
 * - Route, sayfa ve asset tanımlarında yol ataması yapılırken
 * - `modules/common/index.ts` üzerinden paket dışına export
 */

import type { Path } from "./core.types";

export function asPath(path: string): Path {
  return path as Path;
}
