# Vite entegrasyonu

## Kurulum

```bash
npm install @horasan/webmodules
```

## Minimal Vite + TypeScript

```ts
// main.ts
import { Editor } from "@horasan/webmodules";

new Editor({
  container: "#wm",
  project: { metadata: { name: "Demo", version: "1.0.0" }, pages: [] },
});
```

Örnek: [`examples/vanilla-vite`](../examples/vanilla-vite).

## Yerel geliştirme (monorepo)

```json
{
  "dependencies": {
    "@horasan/webmodules": "file:../.."
  }
}
```

Önce kökte `npm run build`.

## Vite alias (e2e / gelişmiş)

Paket build çıktısına doğrudan alias:

```ts
// vite.config.ts
resolve: {
  alias: {
    "@horasan/webmodules": path.resolve(__dirname, "../../dist/esm/index.js"),
  },
},
```

## SSR

Editör **yalnızca tarayıcıda** çalışır. Next/Nuxt SSR route'larında `dynamic import` + `"use client"` kullanın. `document is not defined` → editörü client-only mount edin.

## sideEffects

`package.json` `sideEffects` CSS inject dosyalarını işaretler. Tree-shaking için barrel import (`@horasan/webmodules`) yeterlidir; stil enjeksiyonu ilk mount'ta otomatik.

## Production build

Vite host'unuzda `@horasan/webmodules` normal dependency olarak bundle edilir. CodeMirror ve editör CSS'i boyutu artırır — bkz. [troubleshooting.md](./troubleshooting.md).
