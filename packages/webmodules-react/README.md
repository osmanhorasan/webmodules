# @horasan/webmodules-react

React hooks for [`@horasan/webmodules`](../../README.md). Core pakete React bağımlılığı eklemez.

```tsx
import { useRef, useMemo } from "react";
import { useEditor } from "@horasan/webmodules-react";

const options = useMemo(() => ({ features: { onboarding: false }, project }), [project]);

function Host() {
  const ref = useRef<HTMLDivElement>(null);
  useEditor(ref, options);
  return <div ref={ref} style={{ height: "100vh" }} />;
}
```

Peer dependencies: `react`, `react-dom`, `@horasan/webmodules`.
