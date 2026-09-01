# UI Kit / Eklenti Yazarlık Rehberi

Bu rehber, webmodules için **UI Kit** ve **plugin** paketlerinin nasıl yazılacağını, paketlenip kurulacağını ve registry’ye yayınlanacağını anlatır.

## Üç yazarlık yolu

| Yol | Ne için | Çıktı |
|-----|---------|--------|
| **A. Editörden dışa aktar** | Tasarımcı / hızlı paylaşım | `.wmkit` dosyası |
| **B. `defineExtension` (npm)** | Host uygulamaya gömülü kit veya trusted plugin | JS paketi |
| **C. Bundle** | Data + plugin runtime | `.wmkit` veya npm |

---

## A. Editörden UI Kit

1. Projede bileşen / layout / tema / asset tasarlayın.
2. Sol rail → **Eklentiler** → **Dışa aktar**.
3. Kit ID, ad, sürüm girin; dahil edilecek varlıkları işaretleyin.
4. **UI Kit olarak indir (.wmkit)** ile paketi alın.
5. Diğer projede **Dosyadan kur** veya Registry’ye yayınlayın.

Top-bar **Dışa aktar → UI Kit (.wmkit)** de tüm proje içeriğiyle hızlı export verir.

---

## B. `defineExtension` (npm / host)

```ts
import { defineExtension, type ExtensionPackage } from "@horasan/webmodules";

export const acmeUiKit: ExtensionPackage = defineExtension({
  manifest: {
    id: "acme.ui-kit",
    name: "Acme UI Kit",
    version: "1.0.0",
    kind: "ui-kit",
    license: "MIT",
    engines: { webmodules: "^2.0.0" },
    contributes: { components: true, themes: false },
  },
  content: {
    components: [
      /* Component şemaları */
    ],
  },
});

// Host
new Editor({
  container: "#app",
  extensions: [acmeUiKit],
});
```

Trusted plugin (host process):

```ts
defineExtension({
  manifest: {
    id: "acme.tools",
    name: "Acme Tools",
    version: "1.0.0",
    kind: "plugin",
    contributes: { panels: true, toolbarActions: true },
    permissions: ["panels", "toolbar", "hooks"],
  },
  activate(ctx) {
    ctx.registerPanel({
      id: "acme-tools",
      title: "Acme",
      zone: "left",
      mount(container) {
        container.textContent = "Acme Tools paneli";
      },
    });
    ctx.notify("Acme Tools aktif");
    return () => ctx.notify("Acme Tools kapandı");
  },
});
```

---

## C. `.wmkit` paket formatı

```
my-kit.wmkit          # zip
  manifest.json
  content/
    components.json
    layouts.json
    themes.json
    assets.json
    assets/<id>
    api.json
    blocks.json
  plugin/index.js     # sadece plugin | bundle
  README.md
  icon.png
```

`manifest.integrity` pack sırasında otomatik üretilir; install’da doğrulanır.

### Sandbox plugin (`.wmkit` içi)

Trusted `activate` yerine zip içine `plugin/index.js` koyun. Script Worker sandbox’ta çalışır:

```js
function activate(ctx) {
  ctx.registerPanel({
    id: "hello-panel",
    title: "Hello",
    html: "<p>Sandbox panel</p>",
  });
  ctx.notify("Hello from sandbox");
}
```

İzinler: `permissions: ["panels","toolbar","hooks"]`. İzinsiz çağrı reddedilir.

---

## Kurulum ve çakışma

- Politika: **skip** | **replace** | **rename** (panel modalı).
- ID’ler `ext:{manifestId}:{localId}` namespace’i ile yazılır.
- Kaldırırken varsayılan: sahipli içerik de silinir (`keepContent` ile bırakılabilir).

## Bağımlılıklar

```json
"dependencies": [{ "id": "acme.base-kit", "version": "^1.0.0" }]
```

Eksik bağımlılık kurulum hatası üretir; önce Keşfet’ten bağımlılığı kurun.

## Registry (HTTP)

Opsiyonel sunucu (`npm run serve` → `http://localhost:3920`):

```ts
new Editor({
  container: "#app",
  registryUrl: "http://localhost:3920",
  registryApiKey: process.env.WM_API_KEY, // yazma için
});
```

- Keşfet: ara / kur / güncelle
- Dışa aktar → **Registry’ye yayınla** (`POST /extensions`)

Memory registry her zaman fallback olarak Demo UI Kit’i sunar.

## Örnek paket

Bkz. [`examples/acme-ui-kit`](../examples/acme-ui-kit).

## Public API özeti

- `defineExtension`
- `packExtensionToWmkit` / `unpackWmkit` / `parseExtensionPackage`
- `editor.installExtension` / `uninstallExtension` / `exportUiKit` / `downloadUiKit`
- `createHttpExtensionRegistry` / `setExtensionRegistryClient` / `publishExtensionToHttpRegistry`
- Tipler: `ExtensionManifest`, `ExtensionPackage`, `InstalledExtension`
