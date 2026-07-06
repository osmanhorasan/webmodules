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

### Proje kayıt API

```bash
cd ../webmodules-server
npm start
# http://localhost:3920
```

Editör ayarlarında:
- Kayıt yöntemi: **Veritabanı (API)**
- Proje kayıt API: `http://localhost:3920`

Sözleşme:
- `POST /` veya `POST /project` — `{ project, savedAt }`
- `GET /project` — `{ project }`

## Özellikler

- Sayfa / layout / component / tema / route yönetimi
- Canvas: seçim, resize, sürükle-bırak, viewport önizleme
- Flex sütun layout blokları
- Kod editörü (HTML/JSON)
- JSON ve **Site ZIP** dışa aktarma (asset dosyaları + opsiyonel canlı API verisi)
- localStorage ve API persistence

## Test

```bash
npm test
```

## Paket yapısı

- `src/controllers/editor` — `Editor` sınıfı
- `src/controllers/api` — içerik API istemcisi
- `src/modules/project` — `ProjectSchema` tipleri
