# Quickstart — @horasan/webmodules

## Kurulum

```bash
npm install @horasan/webmodules
```

React hook (önerilen):

```bash
npm install @horasan/webmodules-react
```

Yerel monorepo:

```bash
npm install && npm run build
```

## Minimal host (vanilla)

```ts
import { Editor } from "@horasan/webmodules";

const editor = new Editor({ container: "#wm" });
// cleanup
editor.destroy();
```

Örnek: [examples/vanilla-vite](../examples/vanilla-vite).

## React (`useEditor`)

```tsx
import { useRef, useMemo } from "react";
import { useEditor } from "@horasan/webmodules-react";

export function EditorHost() {
  const ref = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => ({
      project: {
        metadata: { name: "Demo", version: "1.0.0" },
        pages: [],
      },
    }),
    [],
  );

  useEditor(ref, options);
  return <div ref={ref} className="h-screen w-full" />;
}
```

`options` değişince editör yeniden mount edilir — stabil referans için `useMemo` kullanın.

Örnek: [examples/react-vite](../examples/react-vite).

## Sık seçenekler

```ts
new Editor({
  container: "#wm",
  locale: "en",
  features: {
    onboarding: true,
    autoSave: false,
    strictPreviewIsolation: false,
  },
  // ui: false → headless (panel yok)
});
```

## Persistence

Varsayılan: `localStorage`. Opsiyonel HTTP:

```bash
npm run serve
# http://localhost:3920
```

## Extensions

- Yazarlık: [extensions-authoring.md](./extensions-authoring.md)
- Güvenlik: [threat-model.md](./threat-model.md)
- Örnek kit: `examples/acme-ui-kit`

## Sonraki adımlar

- [api-reference.md](./api-reference.md)
- [integration-vite.md](./integration-vite.md) / [integration-next.md](./integration-next.md)
- [testing.md](./testing.md)
