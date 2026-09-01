# Sorun giderme

## `document is not defined`

Editör tarayıcı API'si kullanır. SSR sırasında import etmeyin; Next'te `dynamic(..., { ssr: false })` veya client-only `useEffect` / `useEditor`.

## React StrictMode çift mount

Development'ta React bileşeni iki kez mount eder. `destroy()` cleanup'ta çağrılmalı. `@horasan/webmodules-react` `useEditor` bunu yapar.

## Editör iki kez görünüyor

Aynı `container`'a iki `Editor` instance'ı vermeyin. Container'ı temizleyin veya önceki instance'ı `destroy()` edin.

## Bundle boyutu büyük

Beklenen: CodeMirror, stil panelleri, simülatör. Headless kullanım: `ui: false`. Lazy load: route bazlı dynamic import.

## Önizleme / simülatör kısıtlı

`features.strictPreviewIsolation: true` → iframe `allow-same-origin` kapalı. Canlı veri bağlama veya `contentDocument` enjeksiyonu kısıtlanabilir. Bkz. [threat-model.md](./threat-model.md).

## Extension kurulumu başarısız

`integrity` uyuşmazlığı veya semver (`engines.webmodules`). Paketi güvenilir kaynaktan alın.

## localStorage persistence

`PersistenceController.saveLocal` tarayıcı storage kullanır; private mode veya quota hatalarında try/catch host tarafında.

## Test

- Unit: `npm test`
- E2E: `npm run test:e2e` (önce `npm run build`)
- Bkz. [testing.md](./testing.md)
