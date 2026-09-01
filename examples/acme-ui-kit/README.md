# Acme UI Kit (örnek)

`defineExtension` ile yazılmış örnek **bundle** (UI Kit + trusted plugin).

## Host’ta kullan

```ts
import { Editor } from "@horasan/webmodules";
import { acmeUiKit } from "./examples/acme-ui-kit/src";

new Editor({
  container: "#app",
  extensions: [acmeUiKit],
  registryUrl: "http://localhost:3920", // opsiyonel
});
```

## .wmkit üret

```bash
cd webmodules
npm run build
node examples/acme-ui-kit/scripts/build-wmkit.mjs
# → examples/acme-ui-kit/dist/acme.ui-kit.wmkit
```

Detay: [docs/extensions-authoring.md](../../docs/extensions-authoring.md)
