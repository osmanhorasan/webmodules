# Webmodules

JSON/HTML tabanlı görsel web editörü motoru. React veya vanilla JS uygulamalarına gömülebilir.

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
import { Editor } from "webmodules";

const editor = new Editor({
  container: "#app",
  project: {
    metadata: { name: "Proje", version: "1.0.0" },
    pages: [{ id: "home", name: "home", title: "Ana", route: "/", content: [] }],
  },
});

// Temizlik
editor.destroy();
```

## Proje kaydı (`PersistenceController`)

npm kütüphanesi olarak **sunucu başlatmak zorunlu değildir**. Varsayılan kayıt yeri tarayıcı `localStorage`'dır; dosya indirme/içe aktarma da tamamen istemci tarafındadır.

```typescript
import { Editor, PersistenceController } from "webmodules";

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

## Gelişmiş API (derin import)

Log, Factory ve Legacy şema dönüşümü ana barrel’dan çıkarılmıştır. İleri kullanım için:

```typescript
import { LogControllers } from "webmodules/dist/controllers/log";
import { FactoryRegistry } from "webmodules/dist/controllers/factory";
import { LegacyControllers } from "webmodules/dist/controllers/legacy";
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
```

## Sürüm / publish

1. `CHANGELOG.md` güncelleyin ([Keep a Changelog](https://keepachangelog.com/))
2. `package.json` `version` artırın
3. `npm run build` + `npm test`
4. `npm publish` (`prepublishOnly` build çalıştırır)

## Paket yapısı

- `src/controllers/persistence` — `PersistenceController` (kayıt adaptörleri)
- `server/` — opsiyonel proje kayıt API (`npm run serve`)
- `DEPRECATIONS.md` — kaldırılacak public API listesi
- `src/controllers/editor` — `Editor` sınıfı
- `src/controllers/api` — içerik API istemcisi
- `src/modules/project` — `ProjectSchema` tipleri
