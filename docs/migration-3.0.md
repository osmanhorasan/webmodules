# 3.0 geçiş rehberi

`@horasan/webmodules` 3.0.0 public yüzeyi netleştirir ve npm ürün fazlarını (e2e, örnekler, React hook, dokümantasyon, release) tamamlar.

## Zorunlu adımlar

### 1. Sürüm pin

```json
{
  "dependencies": {
    "@horasan/webmodules": "^3.0.0"
  }
}
```

Extension manifest:

```json
"engines": { "webmodules": "^3.0.0" }
```

### 2. Import yolu

Yalnızca paket kökü desteklenir:

```ts
import { Editor } from "@horasan/webmodules";
```

`@horasan/webmodules/dist/esm/controllers/...` deep import **semver dışıdır**; 3.0'da kaldırılmayı hedefler.

### 3. React

Resmi hook paketi:

```bash
npm install @horasan/webmodules-react
```

```tsx
import { useEditor } from "@horasan/webmodules-react";
```

## Yeni özellikler (2.x → 3.0)

| Özellik | Not |
|---------|-----|
| Playwright e2e | Host sözleşmesi CI'da |
| `examples/vanilla-vite`, `examples/react-vite` | Kopyala-yapıştır host |
| `@horasan/webmodules-react` | `useEditor`, `useEditorProject` |
| `features.strictPreviewIsolation` | Opt-in simülatör sıkılaştırma |
| Dokümantasyon seti | `docs/api-reference.md`, integration rehberleri |

## Kaldırılan / deprecated

Bkz. [DEPRECATIONS.md](../DEPRECATIONS.md). 2.0'da kaldırılan semboller (`PanelLeftRail`, `ComponentEditorController`, vb.) 3.0'da da yoktur.

## Kontrol listesi

- [ ] `import` yalnızca `@horasan/webmodules`
- [ ] Extension `engines.webmodules` ^3.0.0
- [ ] `npm test` / host smoke yeşil
- [ ] React host'larda `useEditor` veya manuel `destroy()` cleanup

## 2.x'ten geri dönüş

`npm install @horasan/webmodules@2` — 2.0.0 son 2.x minor'dur; 2.1+ yamaları plana göre 3.0 öncesi dalda yayınlanmış olabilir.
