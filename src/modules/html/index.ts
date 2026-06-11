/**
 * @fileoverview HTML modülü — barrel export
 * @module html
 *
 * Ne iş yapar?
 * html_element.types.ts exportlarını birleştirir.
 *
 * Nerede kullanılır?
 * - src/index.ts
 * - controllers/html
 * - controllers/render
 * - controllers/page
 * - controllers/layout
 */
export * from "./html_element.types";
export * from "./element-schema.types";
export * from "./element-schema.registry";
