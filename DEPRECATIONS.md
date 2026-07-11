# Deprecated API — 2.0.0'da kaldırıldı

Aşağıdaki semboller **2.0.0** ile public API'den çıkarıldı.

| Eski | Yerine |
|------|--------|
| `ensureDefaultStyles` | `ensureWebmodulesStyles` |
| `PanelLeftRail` | `PanelZoneRail` |
| `ComponentEditorController` | `Editor.enterComponentEditMode` |
| `findPageParentFolderId` | `findNodeParentFolderId` |
| `DEFAULT_THEME_ID` | `DEFAULT_LIGHT_THEME_ID` |
| `messages` (i18n alias) | `messagesTr` / `getMessages()` |

Sol panel `LEFT_RAIL_*` sabitleri `PanelZoneRail` alias'ı olarak tutulur (davranış aynı).
