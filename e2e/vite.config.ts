import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(rootDir, "host"),
  server: {
    host: "127.0.0.1",
    port: Number(process.env.WM_E2E_PORT ?? 4173),
    strictPort: true,
  },
  resolve: {
    alias: {
      "@horasan/webmodules": path.resolve(rootDir, "../dist/esm/index.js"),
    },
  },
});
