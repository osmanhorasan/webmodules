# npm publish — @horasan/webmodules

## Önkoşullar

1. npm hesabında `@horasan` scope yetkisi
2. `CHANGELOG.md` güncel, sürüm `package.json` ile uyumlu
3. `npm run prepublish:check` yeşil (unit + build + smoke + e2e)
4. Git tag: `v3.0.0` (örnek)

## Yerel doğrulama

```bash
npm ci
npm run prepublish:check
```

## Manuel yayın

```bash
npm publish --access public --provenance
```

React paketi:

```bash
npm run build -w @horasan/webmodules-react
npm publish -w @horasan/webmodules-react --access public --provenance
```

## GitHub Actions

[`.github/workflows/release.yml`](../.github/workflows/release.yml) — `workflow_dispatch`:

- `NPM_TOKEN` secret (npm automation token)
- `prepublish:check` sonrası her iki paket `--provenance` ile yayınlanır

## Çıktı biçimleri

| Alan | Yol |
|------|-----|
| `import` | `dist/esm/index.js` |
| `require` | `dist/cjs/index.js` |
| `types` | `dist/esm/index.d.ts` |

Yalnızca paket kökü (`@horasan/webmodules`) desteklenir; deep import semver dışıdır.

## Demo sunucu

`server/` geliştirme persistence + registry API'sidir; üretimde kendi API'nizi kullanın.

## Tüketici

```bash
npm install @horasan/webmodules @horasan/webmodules-react
```

```ts
import { Editor } from "@horasan/webmodules";
import { useEditor } from "@horasan/webmodules-react";
```

## GitHub Release

Tag push sonrası Release notlarını `CHANGELOG.md` ilgili sürüm bölümünden doldurun.
