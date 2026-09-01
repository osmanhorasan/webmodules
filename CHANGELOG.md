# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.0.0] - 2026-09-02

### Added

- Playwright e2e host contract (`e2e/`, `npm run test:e2e`, CI job)
- Consumer examples: `examples/vanilla-vite`, `examples/react-vite`
- `@horasan/webmodules-react` — `useEditor`, `useEditorProject`
- `features.strictPreviewIsolation` — opt-in simülatör sandbox sıkılaştırma
- `simulator-sandbox.helpers` + unit tests
- Dokümantasyon: api-reference, integration (Vite/Next/CJS), troubleshooting, testing, bundle-size, migration-3.0
- `SECURITY.md`, `SUPPORT.md`, issue templates
- Release workflow (`release.yml`), `prepublish:check`, `build:examples`
- README badges ve dokümantasyon indeksi

### Changed

- Sürüm 3.0.0 — deep import yolları desteklenmez (yalnızca paket kökü)
- Extension `engines.webmodules` hedefi ^3.0.0
- `DEPRECATIONS.md` 3.0 yüzey notları

### Fixed

- E2E panel toolbar: zone rail aktivasyonu ve persistence host bridge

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
