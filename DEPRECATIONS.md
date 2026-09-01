# Deprecated API

## 2.0.0'da kaldırıldı

| Eski | Yerine |
|------|--------|
| `ensureDefaultStyles` | `ensureWebmodulesStyles` |
| `PanelLeftRail` | `PanelZoneRail` |
| `ComponentEditorController` | `Editor.enterComponentEditMode` |
| `findPageParentFolderId` | `findNodeParentFolderId` |
| `DEFAULT_THEME_ID` | `DEFAULT_LIGHT_THEME_ID` |
| `messages` (i18n alias) | `messagesTr` / `getMessages()` |

Sol panel `LEFT_RAIL_*` sabitleri `PanelZoneRail` alias'ı olarak tutulur (davranış aynı).

## 3.0.0 — desteklenmeyen yüzey

| Kullanım | Durum |
|----------|--------|
| `@horasan/webmodules/dist/esm/controllers/*` deep import | **Desteklenmiyor** — yalnızca paket kökü (`@horasan/webmodules`) |
| `webmodules` (unscoped) paket adı | `@horasan/webmodules` kullanın |
| Extension `engines.webmodules: ^2.x` | `^3.0.0` güncelleyin |

Barrel snapshot (`exports.snapshot.test.ts`) kasıtlı public API listesidir; 3.0'da review ile küçültülür.
