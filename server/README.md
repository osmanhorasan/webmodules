# Opsiyonel persistence sunucusu

webmodules editörünün **Proje kayıt API** sözleşmesini uygulayan minimal HTTP sunucu. Sunucu **zorunlu değildir** — `PersistenceController` localStorage ve JSON dosya ile çalışır.

## Çalıştırma

```bash
cd webmodules
npm run serve
# http://localhost:3920
```

## Sözleşme

| Method | Path | Body / yanıt |
|--------|------|----------------|
| `GET` | `/health` | `{ ok, hasProject }` |
| `GET` | `/project` | `{ project, savedAt? }` |
| `POST` | `/` veya `/project` | `{ project, savedAt?, connection? }` → `{ ok, savedAt }` |
| `GET` | `/projects` | `{ projects: [{ id, name, savedAt }] }` |
| `GET/POST` | `/projects/:id` | Çoklu proje kaydı |

CORS açıktır. Proje `server/data/projects/*.json` dosyalarına yazılır.

Opsiyonel `WM_API_KEY` ortam değişkeni ayarlanırsa yazma isteklerinde `X-Api-Key` veya `Authorization: Bearer` gerekir.

## Editör ayarları

1. Ayarlar → Kayıt → **Veritabanı (API)**
2. Proje kayıt API: `http://localhost:3920`
3. Bağlantıyı test et
