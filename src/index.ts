/**
 * @fileoverview Enterprise-grade TypeScript interfaces for Drag & Drop JSON to HTML Render Project
 * @author Horasan Team
 * @version 2.0.0
 * @license MIT
 *
 * Modüler, OOP prensipleriyle uyumlu, fonksiyonel ve kullanışlı tip tanımları
 *
 * @example
 * ```typescript
 * import { ProjectSchema, HTMLElement, Component, createComponent } from './interfaces';
 *
 * const component = createComponent("comp-1", "Button", { tag: "button", content: "Click me" });
 * ```
 */

export * from "./modules/common/index";
export * from "./modules/asset/index";
export * from "./modules/route/index";
export * from "./modules/navigation/index";
export * from "./modules/layout/index";
export * from "./modules/api/index";
export * from "./modules/builder/index";
export * from "./modules/project/index";
export * from "./modules/theme/index";
export * from "./modules/extension/index";
export * from "./modules/panel/index";
export * from "./modules/block/index";
export * from "./modules/ui/modal/index";
export * from "./controllers/html/index";
export * from "./controllers/component/index";
export * from "./controllers/layout/index";
export * from "./controllers/panel/index";
export * from "./controllers/block/index";
export * from "./controllers/ui/modal/index";
export * from "./controllers/page/index";
export * from "./controllers/route/index";
export * from "./controllers/asset/index";
export * from "./controllers/api/index";
export * from "./controllers/builder/index";
export * from "./controllers/dragdrop/index";
export * from "./controllers/canvas/index";
export * from "./controllers/ui/property-form/index";
export * from "./controllers/event/index";
export * from "./controllers/guards/index";
export * from "./controllers/navigation/index";
export * from "./controllers/project/index";
export * from "./controllers/theme/index";
export * from "./controllers/extension/index";
export * from "./controllers/onboarding/index";
export * from "./controllers/validation/index";
export * from "./controllers/render/index";
export * from "./controllers/persistence/index";
export * from "./modules/editor/persistence.types";
export * from "./modules/editor/runtime-preferences.types";
export type { EditorHost } from "./modules/editor/editor-host.types";
export * from "./controllers/editor/index";
export { buildDemoPageContent } from "./controllers/demo/demo-page-content.helpers";
export {
  STARTER_TEMPLATE_BLOCKS,
  createProductListTemplateBlock,
  createBlogListTemplateBlock,
} from "./controllers/demo/starter-templates.helpers";
export {
  buildDemoTailwindCardComponent,
  buildDemoTailwindCardInstance,
  DEMO_TAILWIND_CARD_COMPONENT_ID,
  DEMO_TAILWIND_CARD_CSS,
} from "./controllers/demo/demo-tailwind-card.helpers";
export {
  mergeComponentImportStyles,
  evaluateCssImport,
  looksLikeTailwindPreflight,
  encodeCssAsDataUrl,
} from "./controllers/stylesheet/tailwind-import.helpers";
export {
  ensureWebmodulesStyles,
  WEBMODULES_STYLES_ID,
  EDITOR_STYLES_ID,
} from "./styles/inject-styles";

/**
 * Host sözleşmesi: `Editor`, `PersistenceController`, `defineExtension`.
 * Gelişmiş / legacy API — ana barrel'dan çıkarıldı; derin import kullanın:
 * - `@horasan/webmodules/dist/esm/controllers/legacy` (veya `dist/cjs/...`)
 * - `@horasan/webmodules/dist/esm/controllers/log`
 * - `@horasan/webmodules/dist/esm/controllers/factory`
 */