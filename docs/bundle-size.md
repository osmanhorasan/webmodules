# Bundle boyutu notları

`@horasan/webmodules` tam editör yüzeyidir; tree-shaking CSS inject ve çekirdek editör kodunu korur.

## Büyük bağımlılıklar

| Paket | Rol |
|-------|-----|
| `codemirror` + `@codemirror/*` | Kod editörü, JSON/HTML panelleri |
| `js-beautify` | HTML formatlama |
| `fflate` | ZIP / static site export |

## Azaltma ipuçları

- Headless: `ui: false` (panel/chrome yok)
- Kullanılmayan panelleri kapatın: `ui: { extensions: false, api: false, ... }`
- Route bazlı `import()` ile lazy load
- Production'da source map kapalı host build

Ölçüm host bundler'ınıza bağlıdır (`vite build --report` veya `webpack-bundle-analyzer`).
