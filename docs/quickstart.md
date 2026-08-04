# Quickstart — @horasan/webmodules

## Kurulum

```bash
npm install @horasan/webmodules
```

Yerel monorepo:

```bash
cd webmodules && npm install && npm run build
cd ../web && npm install && npm run dev
```

## Minimal host (vanilla / React)

```ts
import { Editor } from "@horasan/webmodules";

const editor = new Editor({ container: "#wm" });
// cleanup
editor.destroy();
```

React:

```tsx
useEffect(() => {
  const editor = new Editor({ container: "#wm" });
  return () => editor.destroy();
}, []);
```

## Sık seçenekler

```ts
new Editor({
  container: "#wm",
  locale: "en",
  features: { onboarding: true, autoSave: false },
  // ui: false → headless (panel yok)
});
```

## Persistence

Varsayılan: `localStorage`. Opsiyonel HTTP:

```bash
cd webmodules && npm run serve
# http://localhost:3920
```

## Extensions

- Yazarlık: [extensions-authoring.md](./extensions-authoring.md)
- Güvenlik: [threat-model.md](./threat-model.md)
- Örnek kit: `examples/acme-ui-kit`

## React hook iskeleti (`useEditor`)

```ts
function useEditor(containerId: string) {
  const ref = useRef<Editor>();
  useEffect(() => {
    ref.current = new Editor({ container: containerId });
    return () => {
      ref.current?.destroy();
      ref.current = undefined;
    };
  }, [containerId]);
  return ref;
}
```
