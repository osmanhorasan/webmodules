/**
 * defineExtension paketini .wmkit dosyasına çevirir (data-only; activate npm'de kalır).
 * Çalıştırma (webmodules kökünden):
 *   node --experimental-vm-modules examples/acme-ui-kit/scripts/build-wmkit.mjs
 * veya dist build sonrası:
 *   node examples/acme-ui-kit/scripts/build-wmkit.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "dist");
mkdirSync(outDir, { recursive: true });

const { packExtensionToWmkit, defineExtension } = await import(
  "../../../dist/index.js"
).catch(async () => import("../../../src/index.ts"));

const pkg = defineExtension({
  manifest: {
    id: "acme.ui-kit",
    name: "Acme UI Kit",
    version: "1.0.0",
    kind: "ui-kit",
    description: "Örnek kart (wmkit export)",
    license: "MIT",
    engines: { webmodules: "^2.0.0" },
    contributes: { components: true },
  },
  content: {
    components: [
      {
        id: "acme-card",
        name: "Acme Kart",
        category: "content",
        group: "Acme UI Kit",
        root: {
          tag: "div",
          attributes: {
            class: "acme-card",
            style: "padding:1rem;border:1px solid #e2e8f0;border-radius:8px",
          },
          children: [
            { tag: "h3", content: "Acme Kart" },
            { tag: "p", content: ".wmkit export örneği" },
          ],
        },
      },
    ],
  },
  pluginSource: `
function activate(ctx) {
  ctx.registerPanel({
    id: "acme-sandbox",
    title: "Acme Sandbox",
    html: "<p>Sandbox panel (wmkit plugin)</p>",
  });
  ctx.notify("Acme sandbox aktif");
}
`,
});

const bytes = packExtensionToWmkit({
  ...pkg,
  manifest: {
    ...pkg.manifest,
    kind: "bundle",
    permissions: ["panels", "toolbar", "hooks"],
    entry: "plugin/index.js",
  },
});

const out = join(outDir, "acme.ui-kit.wmkit");
writeFileSync(out, bytes);
console.log("Wrote", out, `(${bytes.length} bytes)`);
