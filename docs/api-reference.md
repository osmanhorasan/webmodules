# API reference — @horasan/webmodules

Özet public yüzey. Tam tipler `dist/esm/index.d.ts` içindedir.

## Editor

```ts
import { Editor } from "@horasan/webmodules";

const editor = new Editor(options);
editor.destroy();
```

| Metot / özellik | Açıklama |
|-----------------|----------|
| `getState()` | `EditorState` — seçim, dirty, edit modları |
| `exportProject()` / `importProject()` | Proje snapshot |
| `getProject()` | Canlı proje referansı |
| `enterLayoutEditMode(id)` / `exitLayoutEditMode()` | İskelet düzenleme |
| `enterComponentEditMode(id)` / `exitComponentEditMode()` | Bileşen düzenleme |
| `on(event, handler)` | Olay aboneliği |

## EditorOptions (gruplar)

Kaynak: `src/modules/editor/editor.types.ts`

| Grup | Alanlar |
|------|---------|
| `container` | CSS seçici veya `HTMLElement` (zorunlu) |
| `project` | Başlangıç `ProjectSchema` |
| `locale` | `"tr"` \| `"en"` |
| `features` | `history`, `dragDrop`, `autoSave`, `validation`, `factory`, `onboarding`, `strictPreviewIsolation` |
| `ui` | Panel bayrakları: `pages`, `properties`, `theme`, `blocks`, `assets`, `layouts`, `routes`, `navigations`, `components`, `api`, `extensions`, `topBar`, `layout` |
| `extensions` | `defineExtension` ile tanımlı kitler |
| `persistence` | `PersistenceController` yapılandırması |

`ui: false` → headless (panel yok).

## PersistenceController

```ts
import { PersistenceController } from "@horasan/webmodules";

await PersistenceController.saveLocal(project, key);
const loaded = await PersistenceController.loadLocalHydrated(key);
```

HTTP: `saveToApi` / `loadFromApi` (host API sorumluluğu).

## defineExtension

```ts
import { defineExtension } from "@horasan/webmodules";

const kit = defineExtension({
  manifest: { id, name, version, kind, contributes },
  content: { components: [] },
  activate(ctx) { /* ... */ },
});
```

Manifest `engines.webmodules`: `^3.0.0` (3.x).

## React (`@horasan/webmodules-react`)

```ts
import { useEditor, useEditorProject } from "@horasan/webmodules-react";
```

Bkz. [quickstart.md](./quickstart.md).

## Desteklenmeyen importlar

3.0 ile yalnızca paket kökü (`@horasan/webmodules`) resmi public API'dir. `dist/esm/controllers/*` deep import yolları **desteklenmez** ve semver dışıdır.
