# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Dual package output: ESM (`dist/esm`) + CommonJS (`dist/cjs`) with `exports.import` / `exports.require`; ESM relative imports get `.js` suffixes post-build
- Editor extract helpers: layout / route / navigation / theme / panel ops (CRUD, navigate, nav HTML, left-panel restore)
- Editor chrome helpers: panel toolbar command map, page folder path/slug forms, layout/route/nav/api modal parsers
- Editor chrome mount helpers: panel container resolve, zone rails, palette/block library, TopBar shortcuts, list/inspector/theme/blocks mounts, canvas selection/reorder/resize/empty/drag-drop
- Editor extract helpers: toolbar/modal CRUD, HTML import pipeline, TopBar host + panel sync catalog, layout/component edit workspace, asset upload/picker, onboarding gate, chrome mount field reset
- Coverage include list now covers Faz 1–5 helper files (thresholds unchanged; soft gate)
- Public barrel snapshot test (host contract: `Editor`, `PersistenceController`, `defineExtension`)
- Editor safety-net tests: lifecycle, pages, history, element CRUD, localStorage save, headless `ui: false`
- Editor extract helpers: history, collection, page CRUD, extension host, element ops, canvas select, chrome unmount
- `EditorHost` type for helper surfaces without coupling to the concrete class
- Onboarding wizard for empty projects; editor container singleton / StrictMode guards
- Extension provenance in components list; Blocks palette grouped by source (Varsayılan / Proje / kit)
- Disabled extensions hide owned UI from panels / palette; theme fallback
- Preview iframe full-height page background
- Product audit doc; scoped package name `@horasan/webmodules`
- SHA-256 extension integrity; sandbox permission + HTML harden; threat-model docs

### Changed

- Editor 2.x facade freeze: `editor.controllers.ts` is still above the 2500–3500 band (~6500 lines) because public CRUD, render, and event wiring stay on the class; Faz 1–5 helpers hold toolbar/modals, TopBar/sync, edit canvas, assets, and onboarding/unmount. Optional 3.0 work (`useEditor`, simulator null-origin, API prune, full e2e) stays deferred until separately approved.
- npm package name `webmodules` → `@horasan/webmodules` (avoid registry collision)
- Docs and examples import `@horasan/webmodules` (including deep `dist/esm/controllers/*` paths)
- CI runs `npm run smoke:package` after build
- Threat model links HTML import allowlist (`html-sanitize.config.ts`); demo server marked development-only
- CI workflow lives under `webmodules/.github` for the motor repo
- Extension install soft integrity mismatch surfaces as blocking toast on activate when strict

### Fixed

- UTF-8 mojibake in `editor.controllers.ts` user-facing strings
- Editor fileoverview claimed `Editor` was not barrel-exported

## [2.0.0] - 2026-07-11

### Added

- npm package surface: `exports`, `files`, MIT `LICENSE`, `sideEffects`
- Vitest coverage soft gate for persistence / style-bind (CI)
- Canvas selection/resize unit smoke + Playwright resize e2e
- Editor extract helpers: `editor-selection-sync`, `editor-events`, `editor-project-ops`
- Style panel: `transform` field; TR section/field i18n consistency; text-align locale labels
- Demo multi-page (`/` + `/about`) + persistence/bind showcase notes in README

### Changed

- `package.json` `license` ISC → MIT (aligned with source headers)
- `tsconfig` excludes `*.test.ts` from `dist`
- Typography text-align labels via `getMessages()`

### Removed

- Public deprecated APIs: `ensureDefaultStyles`, `PanelLeftRail`, `ComponentEditorController`, `findPageParentFolderId`, `DEFAULT_THEME_ID`, i18n `messages` alias

## [1.2.0] - 2026-07-09

### Added

- `PersistenceController` — tek giriş noktası: localStorage, JSON dosya, opsiyonel `saveToApi` / `loadFromApi` (sunucu zorunlu değil)
- `webmodules-server` multi-project routes (`GET/POST /projects/:id`) + optional `WM_API_KEY` auth
- Professional style panel (`wm-sp-*`): layout/flex, size grid, space uniform, typography, borders, effects
- Style panel: 3 breakpoint tabs (mobile / tablet / web full-width base) with top-bar viewport two-way sync
- Style panel v2 UI: font-family picker, multi-layer box-shadow builder, grid columns/rows builder
- Style field data bind attribute (`data-wm-style-binds`) + runtime resolution
- Style bind picker modal (theme + API field selection)
- `align-content` layout control; `inline-flex` / `inline-grid` display options
- Style panel smoke tests + bind/grid helper unit tests
- Playwright e2e: breakpoint tabs, theme token picker, style bind canvas reflection
- Editor/API runtime focused unit tests; editor + canvas selection smoke tests
- `content-api-runtime.style-bind` unit test; editor style bind persistence smoke test

### Changed

- Demo `web` app: hero section + FakeStore API showcase for style panel QA
- Size/space/background/border/typography sections: bind handler, inherit badge, i18n labels
- Border color uniform row: compact side controls, shorthand `border-color` support
- Style panel full i18n (section titles + field labels, TR/EN)
- Inherit badge on size/space fields; hardcoded TR strings removed from style sections
- Deprecated API consumers migrated (`ensureWebmodulesStyles`, `mountThemeTokenSelect`, etc.)
- `features.factory` documented as opt-in (default `false`)
- Filter/transition multi-layer builders (shadow-style UI pattern)
- Google Fonts optional group in font-family picker
- Optional persistence server moved to `webmodules/server` with `npm run serve`

### Removed

- Deprecated `getStyleValuesLegacy` and internal `appendTokenSelect` helper
- Default starter palette blocks (Hero, Blog list, Product list API) — opt-in via `EditorOptions.ui.blocks`
- 4th desktop breakpoint tab (replaced by web full-width base layer)

## [1.0.1] - 2026-07-09

### Added

- Validation results panel in project settings (`validation:failed` / `validation:completed`)
- API endpoint edit modal (`API_ENDPOINT_EDIT_MODAL`)
- Multi-page demo in `web` (`/about`)
- English locale (`messages.en`) + language picker (localStorage)
- Playwright smoke e2e for `web`
- `webmodules-server` JSON persistence companion
- Initial packaged editor engine: canvas, API binding, simulator, ZIP export

### Changed

- Preview uses `resolveLivePreviewProject` as the single live-data source
- Editor helpers extracted: persistence, export, page-ops, preview host
- `features.factory` defaults to `false`
- Public barrel no longer re-exports legacy / log / factory (deep import)

### Removed

- Deprecated public type aliases (`EditorConfig`, `EditorPageListConfig`, …)
- Barrel export of `ensureDefaultStyles` as primary API (still available as deprecated named export)
