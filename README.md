# @horasan/webmodules

[![npm version](https://img.shields.io/npm/v/@horasan/webmodules)](https://www.npmjs.com/package/@horasan/webmodules)
[![CI](https://github.com/osmanhorasan/webmodules/actions/workflows/ci.yml/badge.svg)](https://github.com/osmanhorasan/webmodules/actions/workflows/ci.yml)

JSON/HTML tabanlı görsel web editörü motoru. React veya vanilla JS uygulamalarına gömülebilir.

**npm:** `@horasan/webmodules` · **React hooks:** `@horasan/webmodules-react`

## Dokümantasyon

| Konu | Bağlantı |
|------|----------|
| Hızlı başlangıç | [docs/quickstart.md](docs/quickstart.md) |
| API özeti | [docs/api-reference.md](docs/api-reference.md) |
| Vite entegrasyonu | [docs/integration-vite.md](docs/integration-vite.md) |
| Next.js | [docs/integration-next.md](docs/integration-next.md) |
| CommonJS | [docs/integration-cjs.md](docs/integration-cjs.md) |
| Test stratejisi | [docs/testing.md](docs/testing.md) |
| Sorun giderme | [docs/troubleshooting.md](docs/troubleshooting.md) |
| Bundle boyutu | [docs/bundle-size.md](docs/bundle-size.md) |
| Extensions | [docs/extensions-authoring.md](docs/extensions-authoring.md) |
| Güvenlik | [docs/threat-model.md](docs/threat-model.md) · [SECURITY.md](SECURITY.md) |
| Destek / semver | [SUPPORT.md](SUPPORT.md) |
| npm yayın | [docs/PUBLISH.md](docs/PUBLISH.md) |
| 3.0 geçiş | [docs/migration-3.0.md](docs/migration-3.0.md) |

## Örnekler (Examples)

| Örnek | Açıklama |
|-------|----------|
| [examples/vanilla-vite](examples/vanilla-vite) | Vite + TypeScript, minimal `Editor` mount |
| [examples/react-vite](examples/react-vite) | React + `useEditor` hook |
| [examples/acme-ui-kit](examples/acme-ui-kit) | Extension / UI kit paketi |

```bash
# Kök paketi derleyin
npm install && npm run build

# Vanilla örnek
cd examples/vanilla-vite && npm install && npm run dev

# React örnek (önce packages/webmodules-react build)
cd packages/webmodules-react && npm run build
cd ../../examples/react-vite && npm install && npm run dev
```

## Kurulum

```bash
cd webmodules
npm install
npm run build
```

Demo uygulama:

```bash
cd ../web
npm install
npm run dev
```

## Hızlı başlangıç

```typescript
import { Editor } from "@horasan/webmodules";

const editor = new Editor({
  container: "#app",
  project: {
    metadata: { name: "Proje", version: "1.0.0" },
    pages: [{ id: "home", name: "home", title: "Ana", route: "/", content: [] }],
  },
});

// Temizlik — React useEffect return'ünde çağırın
editor.destroy();
```

### React entegrasyonu

Resmi hook paketi:

```bash
npm install @horasan/webmodules @horasan/webmodules-react
```

```tsx
import { useRef, useMemo } from "react";
import { useEditor } from "@horasan/webmodules-react";

function EditorHost() {
  const ref = useRef<HTMLDivElement>(null);
  const options = useMemo(() => ({ project: { metadata: { name: "Demo", version: "1.0.0" }, pages: [] } }), []);
  useEditor(ref, options);
  return <div ref={ref} style={{ height: "100vh" }} />;
}
```

Manuel mount:

```tsx
useEffect(() => {
  const editor = new Editor({ container: "#wm", project });
  return () => editor.destroy();
}, []);
```

## Eklentiler / UI Kit

Kur, kaldır, `.wmkit` export, Keşfet (registry) ve plugin runtime ürün seviyesindedir.

- Yazarlık rehberi: [docs/extensions-authoring.md](docs/extensions-authoring.md)
- Örnek paket: [examples/acme-ui-kit](examples/acme-ui-kit)
- Registry API: [server/README.md](server/README.md) (`/extensions`)

```ts
import { Editor, defineExtension } from "@horasan/webmodules";

const kit = defineExtension({
  manifest: {
    id: "acme.kit",
    name: "Acme",
    version: "1.0.0",
    kind: "ui-kit",
    contributes: { components: true },
  },
  content: { components: [] },
});

new Editor({
  container: "#app",
  extensions: [kit],
  registryUrl: "http://localhost:3920",
});
```

## 2.0.0 migration

Kaldırılan deprecated export'lar için bkz. [DEPRECATIONS.md](DEPRECATIONS.md). Özet:

- `ensureDefaultStyles` → `ensureWebmodulesStyles`
- `PanelLeftRail` → `PanelZoneRail`
- `ComponentEditorController` → `Editor.enterComponentEditMode`
- `getMessages()` / `messagesTr` kullanın (`messages` alias kaldırıldı)

## Proje kaydı (`PersistenceController`)

npm kütüphanesi olarak **sunucu başlatmak zorunlu değildir**. Varsayılan kayıt yeri tarayıcı `localStorage`'dır; dosya indirme/içe aktarma da tamamen istemci tarafındadır.

```typescript
import { Editor, PersistenceController } from "@horasan/webmodules";

// Sunucu olmadan — localStorage
await PersistenceController.saveLocal(project);
const loaded = await PersistenceController.loadLocalHydrated();

// Sunucu olmadan — JSON dosya
PersistenceController.downloadProjectJson(project);
const fromFile = await PersistenceController.readProjectFromFile(file);

// Editör ile aynı tercihler (Ayarlar → Kayıt)
await PersistenceController.save(editor.exportProject());
const restored = await PersistenceController.load();

// Opsiyonel: kendi API'niz veya demo sunucu (apiUrl gerekir)
await PersistenceController.saveToApi(project, {
  host: "", port: 5432, database: "", username: "", password: "",
  apiUrl: "http://localhost:3920",
});
```

| Yöntem | Sunucu |
|--------|--------|
| `saveLocal` / `loadLocal` | Hayır |
| `downloadProjectJson` / `readProjectFromFile` | Hayır |
| `saveToApi` / `loadFromApi` | Evet (sizin veya referans API) |

## İki API katmanı

| Katman | Alan | Amaç |
|--------|------|------|
| **İçerik API** | `project.api.baseUrl` + `endpoints` | Tasarımlara dış veri bağlama |
| **Proje kayıt API** | Ayarlar → Persistence → `database.apiUrl` | JSON/DB proje kaydı |

Bunlar **karıştırılmamalı**. Editör `features.apiBaseUrl` kullanmaz.

### İçerik API

- Panel: **API** sekmesi — endpoint tanımları ve test isteği
- **Component:** kök öğede veya component inspector'da API seçin → **Veri yapısını yükle**
- **Alt alanlar:** Veri kaynağı = API alanı → listeden prop seçin (title, price, image…)
- Tekil elementler için inspector **Veri** bölümünde doğrudan endpoint de kullanılabilir
- Canvas ve önizlemede otomatik veri bağlanır
- **Site ZIP (canlı veri)** ile export sırasında API yanıtları HTML'e gömülür

### Tailwind component workflow

CDN veya tarayıcı JIT yok. Tasarımı dışarıda Tailwind ile üretip **derlenmiş CSS** ile birlikte içe aktarın:

1. UI’yi Tailwind class’larıyla yazın (v0, shadcn, kendi projeniz…).
2. Utilities-only derleyin (Preflight/base mümkünse kapalı):

```bash
npx @tailwindcss/cli -i ./input.css -o ./output.css
```

`input.css` örneği: yalnızca `@import "tailwindcss/utilities"` veya content scan ile kullanılan class’lar.

3. Editörde **Components → HTML’den içe aktar**:
   - HTML’i yapıştırın
   - Derlenmiş `output.css` içeriğini **Derlenmiş CSS** alanına yapıştırın
   - Ortak kit ise **CSS’i proje geneli stil asset olarak da kaydet** işaretleyin
4. Ham `@tailwind base|components|utilities` dosyası **reddedilir**. Preflight benzeri global reset uyarılır.
5. CSS `component.styles` (ve isteğe bağlı global Media asset) olarak saklanır; canvas ve Site ZIP export CDN’siz çalışır.

Demo uygulamada hazır bir **Tailwind Kart** component’i (`buildDemoTailwindCardComponent`) ve sayfa instance’ı vardır.

### Proje kayıt API (opsiyonel)

Uzak kayıt istemiyorsanız bu bölümü atlayın — `PersistenceController` ile localStorage veya JSON dosya yeterlidir.

Geliştirme / demo için monorepoda opsiyonel referans sunucusu vardır:

```bash
cd webmodules
npm run serve
# http://localhost:3920
```

Editör ayarlarında:
- Kayıt yöntemi: **Veritabanı (API)**
- Proje kayıt API: `http://localhost:3920`

Sözleşme:
- `POST /` veya `POST /project` — `{ project, savedAt }` (varsayılan proje `default`)
- `GET /project` — `{ project }`
- `GET /projects` — `{ projects: [{ id, name, savedAt }] }`
- `GET /projects/:id` — `{ project, savedAt }`
- `POST /projects/:id` — çoklu proje kaydı

Opsiyonel `WM_API_KEY` ortam değişkeni ayarlanırsa yazma isteklerinde `X-Api-Key` veya `Authorization: Bearer` gerekir.

PostgreSQL host/port alanları istemcide isteğe bağlı metadata’dır; sunucu JSON dosyası kullanır.

## Dil

Varsayılan locale `tr`. İngilizce için `src/i18n/messages.en.ts` ve Ayarlar → Dil seçici (`localStorage`: `webmodules.locale`).
Kodda: `getMessages(locale)` / `editor.setLocale("en")`.

## Tema aileleri (Neutral / Red / Blue)

Temalar **aile + light/dark** modeliyle gelir:

- Swatch çubuğundan aile seçin (Neutral, Red, Blue…)
- Mod: Açık / Koyu / Sistem
- **+** ile yeni aile: ad + primary hex → light+dark otomatik üretilir
- Renkler paneli aktif yüzü (light veya dark) düzenler

API: `editor.getThemeFamilies()`, `setActiveFamily()`, `createThemeFamily()`, `openCreateThemeFamilyModal()`.

## Gelişmiş API (derin import)

Log, Factory ve Legacy şema dönüşümü ana barrel’dan çıkarılmıştır. İleri kullanım için:

```typescript
import { LogControllers } from "@horasan/webmodules/dist/esm/controllers/log";
import { FactoryRegistry } from "@horasan/webmodules/dist/esm/controllers/factory";
import { LegacyControllers } from "@horasan/webmodules/dist/esm/controllers/legacy";
```

`features.factory` varsayılanı `false`’tur; fabrika API’sini açmak için `features: { factory: true }` verin.

## Özellikler

- Sayfa / layout / component / tema / route yönetimi
- Canvas: seçim, resize, sürükle-bırak, viewport önizleme
- Flex sütun layout blokları
- Kod editörü (HTML/JSON)
- JSON ve **Site ZIP** dışa aktarma (asset dosyaları + opsiyonel canlı API verisi)
- Stil paneli: 3 breakpoint (mobil / tablet / web tam genişlik) + viewport sync
- Stil veri bağlama modal picker (`theme.*`, `api.*`)
- Opsiyonel persistence sunucusu: `npm run serve` ([server/README.md](server/README.md))

## Test

```bash
npm test
npm run test:coverage   # persistence / style-bind soft gate
```

Monorepo kökünden: `npm run test:all` (unit + Playwright).

## Sürüm / publish

1. `CHANGELOG.md` güncelleyin ([Keep a Changelog](https://keepachangelog.com/))
2. `package.json` `version` artırın
3. `npm run build` + `npm test`
4. `npm publish` (`prepublishOnly` build çalıştırır)

## Paket yapısı

- `src/controllers/persistence` — `PersistenceController` (kayıt adaptörleri)
- `server/` — opsiyonel proje kayıt API (`npm run serve`)
- `DEPRECATIONS.md` — 2.0.0'da kaldırılan API listesi
- `src/controllers/editor` — `Editor` sınıfı
- `src/controllers/api` — içerik API istemcisi
- `src/modules/project` — `ProjectSchema` tipleri
