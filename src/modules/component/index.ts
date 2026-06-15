/**
 * @fileoverview Component modülü — barrel export
 * @module component
 *
 * Ne iş yapar?
 * component.types.ts exportlarını birleştirir.
 *
 * Nerede kullanılır?
 * - src/index.ts
 * - controllers/component
 * - controllers/builder
 * - controllers/project
 */
export * from "./component.types.js";
export * from "./component-category.registry.js";
export * from "./component-group.helpers.js";
