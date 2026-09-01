# npm publish — @horasan/webmodules

## Önkoşullar

1. npm hesabında `@horasan` scope (veya kendi scope’unuz) yetkisi
2. `CHANGELOG.md` güncel
3. `npm test` + `npm run build` + `npm run smoke:package` yeşil
4. Git tag: `v2.0.0`

## Adımlar

```bash
cd webmodules
npm ci
npm test
npm run build
npm publish --access public
```

`package.json` → `"name": "@horasan/webmodules"`, `publishConfig.access: public`.

## Çıktı biçimleri

Paket hem ESM hem CommonJS üretir:

| Alan | Yol |
|------|-----|
| `import` | `dist/esm/index.js` (`type: module`) |
| `require` | `dist/cjs/index.js` |
| `types` | `dist/esm/index.d.ts` |

Yerel doğrulama: `npm run build && npm run smoke:package`.

## Opsiyonel demo sunucu

`files` içindeki `server/` **geliştirme / demo** persistence + registry API’sidir; production için tasarlanmamıştır. CORS açıktır. Üretimde kendi API’nizi kullanın; yazma koruması için `WM_API_KEY`.

## Tüketici

```bash
npm install @horasan/webmodules
```

```ts
import { Editor } from "@horasan/webmodules";
```

CommonJS:

```js
const { Editor } = require("@horasan/webmodules");
```

## GitHub Release

Tag push sonrası Release notlarını `CHANGELOG.md` Unreleased / 2.0.0 bölümünden doldurun.

## Starter şablonlar

`STARTER_TEMPLATE_BLOCKS` varsayılan palete eklenmez. Opt-in:

```ts
import { Editor, STARTER_TEMPLATE_BLOCKS } from "@horasan/webmodules";

new Editor({
  container: "#wm",
  ui: { blocks: { blocks: [...STARTER_TEMPLATE_BLOCKS] } },
});
```
