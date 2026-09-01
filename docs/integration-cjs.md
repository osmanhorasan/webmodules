# CommonJS entegrasyonu

Paket dual ESM/CJS yayınlar.

## require

```js
const { Editor, PersistenceController } = require("@horasan/webmodules");

const editor = new Editor({
  container: "#wm",
  project: { metadata: { name: "CJS", version: "1.0.0" }, pages: [] },
});

editor.destroy();
```

## TypeScript (CJS proje)

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "module": "CommonJS",
    "moduleResolution": "node",
    "esModuleInterop": true
  }
}
```

Tipler: `import type { EditorOptions } from "@horasan/webmodules"`.

## exports haritası

| Koşul | Giriş |
|-------|-------|
| `import` | `dist/esm/index.js` |
| `require` | `dist/cjs/index.js` |
| `types` | `dist/esm/index.d.ts` |

Alt yol (`./dist/...`) **desteklenmez** — yalnızca paket kökü.

## Bundler notu

Webpack 5 / esbuild ESM tercih eder; `require` legacy Node scriptleri içindir.
