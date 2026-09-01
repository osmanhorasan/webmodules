# Next.js entegrasyonu

Editör DOM gerektirir; App Router'da client component kullanın.

## Kurulum

```bash
npm install @horasan/webmodules
# React hook (önerilen)
npm install @horasan/webmodules-react
```

## Client component

```tsx
"use client";

import { useRef, useMemo } from "react";
import { useEditor } from "@horasan/webmodules-react";

export function WebmodulesEditor() {
  const ref = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => ({
      project: {
        metadata: { name: "Next", version: "1.0.0" },
        pages: [],
      },
    }),
    [],
  );

  useEditor(ref, options);

  return <div ref={ref} className="h-screen w-full" />;
}
```

## Dynamic import (SSR güvenli)

Sayfa seviyesinde:

```tsx
import dynamic from "next/dynamic";

const EditorHost = dynamic(() => import("./WebmodulesEditor"), { ssr: false });
```

## Container ref

`#id` seçici yerine `ref` + `HTMLElement` tercih edin (`container: ref.current` hook içinde).

## StrictMode

`useEditor` unmount'ta `destroy()` çağırır; çift mount güvenlidir. Manuel `useEffect` kullanıyorsanız cleanup zorunlu.

## Örnek

[`examples/react-vite`](../examples/react-vite) — Vite tabanlı; Next ile aynı hook deseni.
