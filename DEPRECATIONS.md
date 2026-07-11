# Deprecated API — kaldırma planı

Bu belge `@deprecated` işaretli public export'ların durumunu özetler. **2.0.0** sürümünde kaldırılması planlanır.

| Sembol | Yerine | Not |
|--------|--------|-----|
| `ensureDefaultStyles` | `ensureWebmodulesStyles` | Derin import: `styles/inject-styles` |
| `PanelLeftRail` | `PanelZoneRail` | `panel/panel-zone-rail.controllers` |
| `ComponentEditorController` | `Editor.enterComponentEditMode` | Doğrudan editör API |
| `findPageParentFolderId` | `findNodeParentFolderId` | `page/page-tree.helpers` |
| `DEFAULT_LIGHT_THEME_ID` (alias) | `DEFAULT_LIGHT_THEME_ID` | `modules/theme/theme.defaults` |
| `messagesTr` (alias) | `messagesTr` / `getMessages()` | `i18n/messages.tr` |

Repo içi tüm yeni kod `PanelZoneRail`, `ensureWebmodulesStyles` ve `Editor.enterComponentEditMode` kullanmalıdır.
