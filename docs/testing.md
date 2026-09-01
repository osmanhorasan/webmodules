# Test stratejisi

`@horasan/webmodules` iki katmanlı test kullanır:

| Katman | Araç | Kapsam |
|--------|------|--------|
| Unit / smoke | Vitest (jsdom) | Helper saf fonksiyonlar, Editor davranış smoke, barrel snapshot |
| E2E | Playwright | Tarayıcıda gerçek mount: toolbar modal, edit modu, onboarding, destroy |

## Yerel çalıştırma

```bash
npm test
npm run build
npm run test:e2e
```

İlk çalıştırmada `pretest:e2e` Chromium indirir (`~150MB`, `ms-playwright` altına). Manuel kurulum:

```bash
npx playwright install chromium
```

E2E `webServer` olarak `e2e:serve` kullanır (build + Vite); `dist` güncel olmalıdır.

## CI

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) — build, smoke, vitest, coverage. E2E aynı workflow içinde Playwright ile çalışır.

## Host entegrasyon testi önerisi

Tüketici uygulamanızda minimum:

1. `new Editor({ container })` mount
2. `exportProject()` / `destroy()` round-trip
3. Kullandığınız panel toolbar aksiyonları (sayfa ekle, medya yükle vb.)

Örnek host: [`e2e/host/main.ts`](../e2e/host/main.ts).
