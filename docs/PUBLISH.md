# npm publish — @horasan/webmodules

## Önkoşullar

1. npm hesabında `@horasan` scope (veya kendi scope’unuz) yetkisi
2. `CHANGELOG.md` güncel
3. `npm test` + `npm run build` yeşil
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

## Tüketici

```bash
npm install @horasan/webmodules
```

```ts
import { Editor } from "@horasan/webmodules";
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
